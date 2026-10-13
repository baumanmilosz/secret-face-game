import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PublicState, ServerMessage } from "@secret-face/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 8900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
let wrangler: ChildProcess;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function until(check: () => boolean, timeout = 5000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeout) throw new Error("Timed out waiting for condition");
    await wait(20);
  }
}

beforeAll(async () => {
  mkdirSync(join(root, "../web/dist"), { recursive: true });
  wrangler = spawn("npx", ["wrangler", "dev", "--port", String(PORT), "--ip", "127.0.0.1"], {
    cwd: root,
    env: { ...process.env, NO_PROXY: "*", no_proxy: "*" },
    stdio: "ignore",
  });
  const start = Date.now();
  for (;;) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) break;
    } catch {
      // not up yet
    }
    if (Date.now() - start > 60_000) throw new Error("wrangler dev did not start");
    await wait(300);
  }
}, 70_000);

afterAll(() => {
  wrangler?.kill();
});

class TestClient {
  ws: WebSocket;
  state?: PublicState;
  secret?: number;
  playerId?: string;
  token?: string;
  errors: string[] = [];
  reactions: { playerId: string; emoji: string }[] = [];
  received: string[] = [];
  private opened: Promise<void>;

  constructor(code: string) {
    this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/api/rooms/${code}/ws`);
    this.opened = new Promise((resolve, reject) => {
      this.ws.once("open", () => resolve());
      this.ws.once("error", reject);
    });
    this.ws.on("message", (raw) => {
      const message = JSON.parse(String(raw)) as ServerMessage<PublicState>;
      this.received.push(message.type);
      if (message.type === "state") this.state = message.state;
      if (message.type === "secret") this.secret = message.characterId;
      if (message.type === "welcome") {
        this.playerId = message.playerId;
        this.token = message.token;
      }
      if (message.type === "error") this.errors.push(message.error);
      if (message.type === "reaction") this.reactions.push({ playerId: message.playerId, emoji: message.emoji });
    });
  }

  async send(message: object) {
    await this.opened;
    this.ws.send(JSON.stringify(message));
  }

  close() {
    this.ws.close();
  }
}

async function createRoom(): Promise<string> {
  const response = await fetch(`${BASE}/api/rooms`, { method: "POST" });
  expect(response.status).toBe(201);
  return ((await response.json()) as { code: string }).code;
}

async function joined(code: string, nickname: string) {
  const client = new TestClient(code);
  await client.send({ type: "join", nickname });
  await until(() => client.playerId !== undefined);
  return client;
}

describe("worker", () => {
  it("plays a full 3-player game over WebSockets", async () => {
    const code = await createRoom();
    expect(code).toMatch(/^[A-Z]{4}$/);
    const host = await joined(code, "Ania");
    const bob = await joined(code, "Bartek");
    const cel = await joined(code, "Celina");
    const all = [host, bob, cel];
    await until(() => all.every((c) => c.state?.players.length === 3));
    expect(host.state!.hostId).toBe(host.playerId);

    await bob.send({ type: "start" });
    await wait(150);
    expect(host.state!.phase).toBe("lobby");

    await host.send({ type: "start" });
    await until(() => all.every((c) => c.state?.phase === "playing" && c.secret !== undefined));
    expect(new Set(all.map((c) => c.secret)).size).toBe(3);

    const byId = new Map(all.map((c) => [c.playerId!, c]));
    let guard = 0;
    while (host.state!.phase === "playing" && guard++ < 10) {
      const actor = byId.get(host.state!.turnPlayerId)!;
      const victim = host.state!.players.find((p) => p.alive && p.id !== actor.playerId)!;
      const logLength = host.state!.log.length;
      await actor.send({ type: "guess", targetId: victim.id, characterId: byId.get(victim.id)!.secret });
      await until(() => host.state!.log.length > logLength);
    }
    expect(host.state!.phase).toBe("finished");
    for (const p of host.state!.players) expect(p.revealedSecret).toBe(byId.get(p.id)!.secret);

    await host.send({ type: "rematch" });
    await until(() => host.state!.phase === "lobby");

    // Nobody ever received another player's secret message.
    for (const c of all) expect(c.received.filter((t) => t === "secret")).toHaveLength(1);
    all.forEach((c) => c.close());
  }, 30_000);

  it("rejects unknown rooms and joins after start", async () => {
    const ghost = new TestClient("ZZZZ");
    await ghost.send({ type: "join", nickname: "x" }).catch(() => undefined);
    await until(() => ghost.errors.length > 0);
    expect(ghost.errors).toEqual(["not_found"]);

    const code = await createRoom();
    const a = await joined(code, "A");
    const b = await joined(code, "B");
    await until(() => a.state?.players.length === 2);
    await a.send({ type: "start" });
    await until(() => a.state?.phase === "playing");
    const late = new TestClient(code);
    await late.send({ type: "join", nickname: "Late" });
    await until(() => late.errors.length > 0);
    expect(late.errors).toEqual(["started"]);
    [a, b].forEach((c) => c.close());
  }, 20_000);

  it("plays solo against a bot that takes its own turns", async () => {
    const code = await createRoom();
    const human = await joined(code, "Solo");
    await human.send({ type: "addBot" });
    await until(() => human.state?.players.length === 2);
    const bot = human.state!.players.find((p) => p.bot)!;
    expect(bot.nickname).toBe("Robo");

    await human.send({ type: "start" });
    await until(() => human.state?.phase === "playing");

    // Whoever starts, within two turns the bot must have acted on its own.
    if (human.state!.turnPlayerId === human.playerId) {
      await human.send({ type: "ask", targetId: bot.id, questionId: "glasses:true" });
    }
    await until(() => human.state!.log.some((e) => e.actorId === bot.id), 6000);
    const botMove = human.state!.log.find((e) => e.actorId === bot.id)!;
    expect(["ask", "guess"]).toContain(botMove.kind);
    if (botMove.kind === "ask") expect(botMove.targetId).toBe(human.playerId);
    await until(() => human.state!.turnPlayerId === human.playerId);
    human.close();
  }, 20_000);

  it("relays valid reactions to everyone, with a cooldown", async () => {
    const code = await createRoom();
    const a = await joined(code, "A");
    const b = await joined(code, "B");
    await until(() => a.state?.players.length === 2);

    await a.send({ type: "react", emoji: "🔥" }); // ignored in the lobby
    await a.send({ type: "start" });
    await until(() => a.state?.phase === "playing");

    await a.send({ type: "react", emoji: "😂" });
    await a.send({ type: "react", emoji: "😮" }); // inside the cooldown, dropped
    await a.send({ type: "react", emoji: "💩" }); // not an allowed reaction
    await until(() => b.reactions.length > 0);
    await wait(300);
    expect(b.reactions).toEqual([{ playerId: a.playerId, emoji: "😂" }]);
    expect(a.reactions).toEqual([{ playerId: a.playerId, emoji: "😂" }]);
    [a, b].forEach((c) => c.close());
  }, 20_000);

  it("resumes a session after a dropped connection", async () => {
    const code = await createRoom();
    const a = await joined(code, "A");
    const b = await joined(code, "B");
    await until(() => a.state?.players.length === 2);
    await a.send({ type: "start" });
    await until(() => b.secret !== undefined);

    const { playerId, token, secret } = b;
    b.close();
    await until(() => a.state!.players.find((p) => p.id === playerId)?.connected === false);

    const again = new TestClient(code);
    await again.send({ type: "resume", playerId, token });
    await until(() => again.secret !== undefined);
    expect(again.secret).toBe(secret);
    await until(() => a.state!.players.find((p) => p.id === playerId)?.connected === true);

    const thief = new TestClient(code);
    await thief.send({ type: "resume", playerId, token: "wrong" });
    await until(() => thief.errors.length > 0);
    expect(thief.errors).toEqual(["invalid_session"]);
    [a, again].forEach((c) => c.close());
  }, 20_000);
});
