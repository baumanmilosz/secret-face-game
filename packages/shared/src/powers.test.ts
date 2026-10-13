import { describe, expect, it } from "vitest";
import { generateBoard } from "./board.ts";
import { GameEngine } from "./engine.ts";

const T0 = 5_000;

function started(players = ["a", "b"]) {
  const engine = new GameEngine(() => 0.3);
  for (const id of players) engine.join(id, id);
  engine.start("a", T0);
  const actor = engine.turnPlayerId;
  const others = players.filter((p) => p !== actor);
  return { engine, actor, other: others[0]!, others, board: generateBoard(engine.publicState().seed, "people") };
}

const player = (engine: GameEngine, id: string) => engine.publicState().players.find((p) => p.id === id)!;

describe("powers", () => {
  it("everyone starts with all three powers", () => {
    const { engine } = started(["a", "b", "c"]);
    for (const p of engine.publicState().players) expect(p.powers).toEqual(["scan", "double", "block"]);
  });

  it("scan reveals a trait, keeps only matching faces, and uses the action", () => {
    const { engine, actor, other, board } = started();
    const secret = board[engine.secretOf(other)!]!;
    expect(engine.scan(actor, other, "hairColor", T0)).toBe(true);
    const candidates = player(engine, other).candidates;
    expect(candidates).toContain(secret.id);
    expect(candidates.every((id) => board[id]!.traits.hairColor === secret.traits.hairColor)).toBe(true);
    expect(engine.publicState().log.at(-1)).toEqual({ kind: "scan", actorId: actor, targetId: other, trait: "hairColor", value: secret.traits.hairColor });
    expect(engine.turnPlayerId).toBe(other);
    expect(player(engine, actor).powers).toEqual(["double", "block"]);
  });

  it("each power works only once and only on your turn", () => {
    const { engine, actor, other } = started();
    expect(engine.scan(other, actor, "hairColor", T0)).toBe(false); // not their turn
    expect(engine.scan(actor, other, "secretSauce", T0)).toBe(false); // unknown trait
    expect(engine.scan(actor, other, "glasses", T0)).toBe(true);
    // Back to the actor's turn, scan is gone.
    engine.ask(other, actor, "glasses:yes", T0);
    expect(engine.scan(actor, other, "eyeColor", T0)).toBe(false);
  });

  it("double gives exactly one extra action and resets the timer", () => {
    const { engine, actor, other } = started();
    expect(engine.double(actor, T0 + 10_000)).toBe(true);
    expect(engine.publicState().bonusAction).toBe(true);
    expect(engine.double(actor, T0)).toBe(false); // already used
    engine.ask(actor, other, "glasses:yes", T0 + 20_000);
    expect(engine.turnPlayerId).toBe(actor);
    expect(engine.publicState().bonusAction).toBe(false);
    expect(engine.turnEndsAt).toBe(T0 + 20_000 + 60_000);
    engine.ask(actor, other, "earrings:yes", T0 + 30_000);
    expect(engine.turnPlayerId).toBe(other);
  });

  it("block makes the target skip their next turn, then wears off", () => {
    const { engine, actor, other } = started();
    expect(engine.block(actor, other, T0)).toBe(true);
    expect(engine.turnPlayerId).toBe(actor); // block does not use the action
    engine.ask(actor, other, "glasses:yes", T0);
    expect(engine.turnPlayerId).toBe(actor); // other was skipped
    expect(engine.publicState().log.at(-1)).toEqual({ kind: "skipped", actorId: other });
    expect(player(engine, other).blocked).toBe(false);
    engine.ask(actor, other, "earrings:yes", T0);
    expect(engine.turnPlayerId).toBe(other);
  });

  it("with three players a block skips only the blocked seat", () => {
    const { engine, actor, others } = started(["a", "b", "c"]);
    const seats = engine.publicState().players.map((p) => p.id);
    const nextSeat = seats[(seats.indexOf(actor) + 1) % 3]!;
    const afterThat = seats[(seats.indexOf(actor) + 2) % 3]!;
    expect(others).toContain(nextSeat);
    engine.block(actor, nextSeat, T0);
    engine.ask(actor, nextSeat, "glasses:yes", T0);
    expect(engine.turnPlayerId).toBe(afterThat);
  });

  it("timeouts drop an unused bonus; rematch restores powers", () => {
    const { engine, actor, other } = started();
    engine.double(actor, T0);
    expect(engine.timeout(engine.turnEndsAt)).toBe(true);
    expect(engine.publicState().bonusAction).toBe(false);
    expect(engine.turnPlayerId).toBe(other);

    engine.guess(other, actor, engine.secretOf(actor), T0);
    expect(engine.phase).toBe("finished");
    engine.rematch("a");
    engine.start("a", T0);
    for (const p of engine.publicState().players) {
      expect(p.powers).toEqual(["scan", "double", "block"]);
      expect(p.blocked).toBe(false);
    }
  });
});
