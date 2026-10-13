import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Client, type Room } from "@colyseus/sdk";
import { QUESTIONS, ROOM_NAME, generateBoard, type SecretMessage } from "@secret-face/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GameRoom } from "./GameRoom.ts";

const PORT = 2600 + Math.floor(Math.random() * 300);
let server: Server;

beforeAll(async () => {
  server = new Server({ transport: new WebSocketTransport() });
  server.define(ROOM_NAME, GameRoom);
  await server.listen(PORT);
});

afterAll(async () => {
  await server.gracefullyShutdown(false);
});

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function until(check: () => boolean, timeout = 3000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeout) throw new Error("Timed out waiting for condition");
    await wait(20);
  }
}

interface TestPlayer {
  room: Room;
  secret?: number;
  /** Every message type this client received (excluding state). */
  messages: string[];
}

async function connect(nickname: string, code?: string): Promise<TestPlayer> {
  const client = new Client(`ws://localhost:${PORT}`);
  const room = code ? await client.joinById(code, { nickname }) : await client.create(ROOM_NAME, { nickname });
  const player: TestPlayer = { room, messages: [] };
  room.onMessage("*", (type, payload) => {
    player.messages.push(String(type));
    if (type === "secret") player.secret = (payload as SecretMessage).characterId;
  });
  return player;
}

describe("GameRoom", () => {
  it("plays a full 3-player game to a winner", async () => {
    const host = await connect("Ania");
    const code = host.room.roomId;
    expect(code).toMatch(/^[A-Z]{4}$/);
    const bob = await connect("Bartek", code);
    const cel = await connect("Celina", code);
    const all = [host, bob, cel];
    const state = () => host.room.state as any;

    await until(() => state().players?.size === 3);
    expect(state().hostId).toBe(host.room.sessionId);

    // Non-host cannot start.
    bob.room.send("start");
    await wait(100);
    expect(state().phase).toBe("lobby");

    host.room.send("start");
    await until(() => state().phase === "playing" && all.every((p) => p.secret !== undefined));

    // Secrets are unique and nobody else's secret is visible in state.
    const secrets = all.map((p) => p.secret!);
    expect(new Set(secrets).size).toBe(3);
    for (const p of state().players.values()) expect(p.revealedSecret).toBe(-1);

    const board = generateBoard(state().seed);
    const byId = new Map(all.map((p) => [p.room.sessionId, p]));

    // Out-of-turn actions are ignored.
    const notTurn = all.find((p) => p.room.sessionId !== state().turnPlayerId)!;
    const logBefore = state().log.length;
    notTurn.room.send("ask", { targetId: host.room.sessionId, questionId: QUESTIONS[0]!.id });
    await wait(100);
    expect(state().log.length).toBe(logBefore);

    // An ask filters the target's candidates, always keeping the true secret.
    const actor = byId.get(state().turnPlayerId)!;
    const target = all.find((p) => p !== actor)!;
    actor.room.send("ask", { targetId: target.room.sessionId, questionId: "glasses:true" });
    await until(() => state().log.length === logBefore + 1);
    const ask = JSON.parse(state().log.at(-1));
    expect(ask.answer).toBe(board[target.secret!]!.glasses);
    const targetState = state().players.get(target.room.sessionId);
    expect(targetState.candidates).toContain(target.secret);
    expect(targetState.candidates.length).toBeLessThan(24);

    // Each turn, the active player guesses the next opponent's secret correctly.
    let guard = 0;
    while (state().phase === "playing" && guard++ < 10) {
      const current = byId.get(state().turnPlayerId)!;
      const victim = [...state().players.values()].find((p: any) => p.alive && p.id !== current.room.sessionId);
      const logLength = state().log.length;
      current.room.send("guess", { targetId: victim.id, characterId: byId.get(victim.id)!.secret });
      await until(() => state().log.length > logLength);
    }

    expect(state().phase).toBe("finished");
    expect(state().winnerId).not.toBe("");
    for (const p of state().players.values()) expect(p.revealedSecret).toBe(byId.get(p.id)!.secret);

    // Rematch returns everyone to the lobby.
    host.room.send("rematch");
    await until(() => state().phase === "lobby");
    expect(state().players.size).toBe(3);

    // Only the owner ever received a secret message; no other private traffic.
    for (const p of all) expect(p.messages.filter((m) => m !== "secret")).toEqual([]);

    await Promise.all(all.map((p) => p.room.leave()));
  });

  it("a wrong guess crosses out the character and passes the turn", async () => {
    const a = await connect("A");
    const b = await connect("B", a.room.roomId);
    const state = () => a.room.state as any;
    await until(() => state().players?.size === 2);
    a.room.send("start");
    await until(() => state().phase === "playing" && a.secret !== undefined && b.secret !== undefined);

    const [actor, victim] = state().turnPlayerId === a.room.sessionId ? [a, b] : [b, a];
    const wrong = (victim.secret! + 1) % 24;
    actor.room.send("guess", { targetId: victim.room.sessionId, characterId: wrong });
    await until(() => state().turnPlayerId === victim.room.sessionId);
    expect(state().players.get(victim.room.sessionId).candidates).not.toContain(wrong);
    expect(state().phase).toBe("playing");

    await Promise.all([a.room.leave(), b.room.leave()]);
  });

  it("rejects joining a game in progress", async () => {
    const a = await connect("A");
    const b = await connect("B", a.room.roomId);
    await until(() => (a.room.state as any).players?.size === 2);
    a.room.send("start");
    await until(() => (a.room.state as any).phase === "playing");
    await expect(connect("Late", a.room.roomId)).rejects.toBeTruthy();
    await Promise.all([a.room.leave(), b.room.leave()]);
  });
});
