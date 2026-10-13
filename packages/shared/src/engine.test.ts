import { describe, expect, it } from "vitest";
import { generateBoard } from "./board.ts";
import { GameEngine } from "./engine.ts";
import { TURN_SECONDS } from "./protocol.ts";
import { answerQuestion, getQuestion } from "./questions.ts";

const T0 = 1_000_000;

function setup(players = ["a", "b", "c"]) {
  const engine = new GameEngine(() => 0.42);
  for (const id of players) expect(engine.join(id, `nick-${id}`).ok).toBe(true);
  return engine;
}

function started(players?: string[]) {
  const engine = setup(players);
  expect(engine.start(engine.publicState().hostId, T0)).toBe(true);
  return engine;
}

describe("GameEngine lobby", () => {
  it("first player is host; nicknames are cleaned", () => {
    const engine = new GameEngine();
    engine.join("a", "  a very long nickname indeed  ");
    engine.join("b", 42);
    const state = engine.publicState();
    expect(state.hostId).toBe("a");
    expect(state.players.map((p) => p.nickname)).toEqual(["a very long nick", "Gracz"]);
  });

  it("only the host can start, and only with enough players", () => {
    const solo = setup(["a"]);
    expect(solo.start("a", T0)).toBe(false);
    const engine = setup();
    expect(engine.start("b", T0)).toBe(false);
    expect(engine.start("a", T0)).toBe(true);
    expect(engine.phase).toBe("playing");
  });

  it("rejects joins when full or started", () => {
    const engine = setup(["a", "b", "c", "d", "e", "f"]);
    expect(engine.join("g", "g")).toEqual({ ok: false, reason: "full" });
    const running = started();
    expect(running.join("z", "z")).toEqual({ ok: false, reason: "started" });
  });

  it("host moves to the next player when the host leaves the lobby", () => {
    const engine = setup();
    engine.leave("a", T0);
    expect(engine.publicState().hostId).toBe("b");
    expect(engine.hasPlayer("a")).toBe(false);
  });
});

describe("GameEngine play", () => {
  it("deals unique secrets that stay out of public state", () => {
    const engine = started();
    const secrets = ["a", "b", "c"].map((id) => engine.secretOf(id));
    expect(new Set(secrets).size).toBe(3);
    const json = JSON.stringify(engine.publicState());
    expect(json).not.toContain("secret\"");
    for (const p of engine.publicState().players) expect(p.revealedSecret).toBe(-1);
  });

  it("asking filters the target's candidates and passes the turn", () => {
    const engine = started();
    const state = engine.publicState();
    const actor = state.turnPlayerId;
    const target = state.players.find((p) => p.id !== actor)!.id;
    const board = generateBoard(state.seed, "people");
    const question = getQuestion("people", "glasses:yes")!;

    expect(engine.ask(actor, target, question.id, T0 + 1000)).toBe(true);
    const after = engine.publicState();
    const expected = answerQuestion(question, board[engine.secretOf(target)!]!);
    expect(after.log.at(-1)).toMatchObject({ kind: "ask", answer: expected });
    expect(after.players.find((p) => p.id === target)!.candidates).toContain(engine.secretOf(target));
    expect(after.turnPlayerId).not.toBe(actor);
    expect(after.turnEndsAt).toBe(T0 + 1000 + TURN_SECONDS * 1000);
  });

  it("ignores out-of-turn, self-targeted and invalid actions", () => {
    const engine = started();
    const { turnPlayerId, players } = engine.publicState();
    const other = players.find((p) => p.id !== turnPlayerId)!.id;
    expect(engine.ask(other, turnPlayerId, "glasses:yes", T0)).toBe(false);
    expect(engine.ask(turnPlayerId, turnPlayerId, "glasses:yes", T0)).toBe(false);
    expect(engine.ask(turnPlayerId, other, "nope", T0)).toBe(false);
    expect(engine.guess(turnPlayerId, other, 99, T0)).toBe(false);
    expect(engine.guess(turnPlayerId, "ghost", 1, T0)).toBe(false);
  });

  it("a wrong guess crosses the character out and passes the turn", () => {
    const engine = started(["a", "b"]);
    const actor = engine.turnPlayerId;
    const victim = actor === "a" ? "b" : "a";
    const wrong = (engine.secretOf(victim)! + 1) % 24;
    expect(engine.guess(actor, victim, wrong, T0)).toBe(true);
    const state = engine.publicState();
    expect(state.players.find((p) => p.id === victim)!.candidates).not.toContain(wrong);
    expect(state.turnPlayerId).toBe(victim);
  });

  it("correct guesses eliminate players until one wins", () => {
    const engine = started();
    let guard = 0;
    while (engine.phase === "playing" && guard++ < 10) {
      const actor = engine.turnPlayerId;
      const victim = engine.publicState().players.find((p) => p.alive && p.id !== actor)!.id;
      expect(engine.guess(actor, victim, engine.secretOf(victim), T0)).toBe(true);
    }
    const state = engine.publicState();
    expect(state.phase).toBe("finished");
    expect(state.winnerId).not.toBe("");
    for (const p of state.players) expect(p.revealedSecret).toBe(engine.secretOf(p.id));
    expect(state.players.reduce((sum, p) => sum + p.score, 0)).toBe(2);
  });

  it("timeout only fires after the deadline", () => {
    const engine = started();
    const first = engine.turnPlayerId;
    expect(engine.timeout(engine.turnEndsAt - 1)).toBe(false);
    expect(engine.timeout(engine.turnEndsAt)).toBe(true);
    expect(engine.turnPlayerId).not.toBe(first);
    expect(engine.publicState().log.at(-1)).toEqual({ kind: "timeout", actorId: first });
  });

  it("a player leaving mid-game is eliminated and the turn moves on", () => {
    const engine = started();
    const current = engine.turnPlayerId;
    engine.leave(current, T0);
    const state = engine.publicState();
    expect(state.players.find((p) => p.id === current)!.alive).toBe(false);
    expect(state.turnPlayerId).not.toBe(current);
  });

  it("the last remaining player wins when others leave", () => {
    const engine = started(["a", "b"]);
    engine.leave("a", T0);
    expect(engine.publicState()).toMatchObject({ phase: "finished", winnerId: "b" });
  });

  it("rematch returns connected players to the lobby with scores kept", () => {
    const engine = started(["a", "b"]);
    const actor = engine.turnPlayerId;
    const victim = actor === "a" ? "b" : "a";
    engine.guess(actor, victim, engine.secretOf(victim), T0);
    expect(engine.rematch("b")).toBe(false); // "a" joined first, so "a" is host
    expect(engine.rematch("a")).toBe(true);
    const state = engine.publicState();
    expect(state.phase).toBe("lobby");
    expect(state.players.find((p) => p.id === actor)!.score).toBe(1);
    expect(engine.secretOf(actor)).toBeUndefined();
  });
});

describe("GameEngine themes", () => {
  it("only the host picks a known theme in the lobby, and the board follows it", () => {
    const engine = setup(["a", "b"]);
    expect(engine.setTheme("b", "robots")).toBe(false);
    expect(engine.setTheme("a", "dragons")).toBe(false);
    expect(engine.setTheme("a", "robots")).toBe(true);
    engine.start("a", T0);
    expect(engine.publicState().theme).toBe("robots");
    expect(engine.setTheme("a", "people")).toBe(false); // locked during the game
    const actor = engine.turnPlayerId;
    const other = actor === "a" ? "b" : "a";
    expect(engine.ask(actor, other, "glasses:yes", T0)).toBe(false); // not a robot question
    expect(engine.ask(actor, other, "antenna:yes", T0)).toBe(true);
  });
});
