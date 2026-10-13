import { describe, expect, it } from "vitest";
import { createRng, generateBoard } from "./board.ts";
import { BOT_NAMES, chooseBotMove, splitEntropy } from "./bot.ts";
import { GameEngine, type PublicState } from "./engine.ts";
import { MAX_PLAYERS } from "./protocol.ts";
import { THEMES } from "./themes/index.ts";
import { getQuestion, splitCandidates } from "./questions.ts";

describe("splitEntropy", () => {
  it("is 1 bit for a perfect split and 0 for a useless one", () => {
    expect(splitEntropy(5, 5)).toBeCloseTo(1);
    expect(splitEntropy(0, 7)).toBe(0);
    expect(splitEntropy(1, 7)).toBeLessThan(splitEntropy(3, 5));
  });
});

describe("engine bots", () => {
  it("only the host adds bots, in the lobby, up to the player limit, with unique names", () => {
    const engine = new GameEngine();
    engine.join("h", "Host");
    expect(engine.addBot("someone")).toBeNull();
    const ids = Array.from({ length: MAX_PLAYERS }, () => engine.addBot("h"));
    expect(ids.filter(Boolean)).toHaveLength(MAX_PLAYERS - 1);
    const names = engine.publicState().players.filter((p) => p.bot).map((p) => p.nickname);
    expect(names).toEqual(BOT_NAMES.slice(0, MAX_PLAYERS - 1));
    expect(engine.removeBot("h", ids[0])).toBe(true);
    expect(engine.removeBot("h", "h")).toBe(false); // humans cannot be removed this way
  });

  it("host never passes to a bot", () => {
    const engine = new GameEngine();
    engine.join("h", "Host");
    engine.addBot("h");
    engine.join("g", "Guest");
    engine.leave("h", 0);
    expect(engine.publicState().hostId).toBe("g");
  });
});

describe("chooseBotMove", () => {
  function playingState(seed: number) {
    const engine = new GameEngine(createRng(seed));
    engine.join("h", "Host");
    const bot = engine.addBot("h")!;
    engine.start("h", 0);
    return { engine, bot, board: generateBoard(engine.publicState().seed, "people") };
  }

  it("asks the most informative question about an opponent", () => {
    const { engine, bot, board } = playingState(3);
    const move = chooseBotMove(engine.publicState(), board, bot, createRng(1))!;
    expect(move.type).toBe("ask");
    if (move.type !== "ask") return;
    expect(move.targetId).toBe("h");
    const candidates = engine.publicState().players.find((p) => p.id === "h")!.candidates;
    const chosen = splitCandidates(candidates, board, getQuestion("people", move.questionId)!);
    const best = Math.max(...["glasses:yes", "earrings:yes", "hairStyle:short", "shirtColor:red"].map((id) => {
      const s = splitCandidates(candidates, board, getQuestion("people", id)!);
      return splitEntropy(s.yes, s.no);
    }));
    expect(splitEntropy(chosen.yes, chosen.no)).toBeGreaterThanOrEqual(best - 1e-9);
  });

  it("guesses a solved board immediately", () => {
    const { engine, bot, board } = playingState(5);
    const state: PublicState = engine.publicState();
    state.players.find((p) => p.id === "h")!.candidates = [7];
    expect(chooseBotMove(state, board, bot, createRng(2))).toEqual({ type: "guess", targetId: "h", characterId: 7 });
  });

  it("games where every seat plays the bot strategy always finish", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed);
      const game = new GameEngine(rng);
      game.join("h", "Host");
      for (let i = 0; i < 3; i++) game.addBot("h");
      game.start("h", 0);
      const board = generateBoard(game.publicState().seed, "people");
      let turns = 0;
      while (game.phase === "playing" && turns++ < 400) {
        const actor = game.turnPlayerId;
        const move = chooseBotMove(game.publicState(), board, actor, rng)!;
        const ok =
          move.type === "ask"
            ? game.ask(actor, move.targetId, move.questionId, turns)
            : game.guess(actor, move.targetId, move.characterId, turns);
        expect(ok).toBe(true);
      }
      expect(game.phase).toBe("finished");
    }
  });

  it("bots finish games in every theme", () => {
    for (const theme of THEMES) {
      for (let seed = 1; seed <= 8; seed++) {
        const rng = createRng(seed * 31);
        const game = new GameEngine(rng);
        game.join("h", "Host");
        game.addBot("h");
        game.addBot("h");
        game.setTheme("h", theme.id);
        game.start("h", 0);
        const board = generateBoard(game.publicState().seed, theme.id);
        let turns = 0;
        while (game.phase === "playing" && turns++ < 400) {
          const actor = game.turnPlayerId;
          const move = chooseBotMove(game.publicState(), board, actor, rng)!;
          if (move.type === "ask") expect(game.ask(actor, move.targetId, move.questionId, turns)).toBe(true);
          else expect(game.guess(actor, move.targetId, move.characterId, turns)).toBe(true);
        }
        expect(game.phase).toBe("finished");
      }
    }
  });
});
