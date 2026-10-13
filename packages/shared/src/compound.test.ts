import { describe, expect, it } from "vitest";
import { generateBoard } from "./board.ts";
import { GameEngine } from "./engine.ts";
import { answerQuestion, buildCompound, compoundId, getQuestion, isCompound, questionsFor, splitCandidates } from "./questions.ts";
import { THEMES } from "./themes/index.ts";

describe("compound questions", () => {
  it("builds natural Polish labels", () => {
    expect(buildCompound("people", "glasses:yes", "and", "facialHair:beard")!.label).toBe("Czy nosi okulary i ma brodę?");
    expect(buildCompound("people", "hairColor:red", "or", "hairColor:black")!.label).toBe("Czy ma rude włosy albo ma czarne włosy?");
    expect(buildCompound("animals", "species:cat", "and", "spots:yes")!.label).toBe("Czy to kot i ma łaty?");
  });

  it("rejects meaningless combinations", () => {
    expect(buildCompound("people", "glasses:yes", "or", "glasses:yes")).toBeUndefined(); // same question
    expect(buildCompound("people", "hairColor:red", "and", "hairColor:black")).toBeUndefined(); // one trait, two values
    expect(buildCompound("people", "glasses:yes", "and", "antenna:yes")).toBeUndefined(); // other theme
    expect(getQuestion("people", "glasses:yes&")).toBeUndefined();
    expect(getQuestion("people", "a&b&c")).toBeUndefined();
  });

  it("round-trips through ids and follows AND / OR logic on every theme", () => {
    for (const theme of THEMES) {
      const [a, b] = questionsFor(theme.id).filter((q, i, all) => q.trait !== all[0]!.trait || i === 0).slice(0, 2);
      const board = generateBoard(5, theme.id);
      for (const op of ["and", "or"] as const) {
        const q = getQuestion(theme.id, compoundId(a!.id, op, b!.id))!;
        expect(isCompound(q)).toBe(true);
        for (const c of board) {
          const x = answerQuestion(a!, c);
          const y = answerQuestion(b!, c);
          expect(answerQuestion(q, c)).toBe(op === "and" ? x && y : x || y);
        }
      }
    }
  });

  it("a well-chosen compound splits better than either part", () => {
    const board = generateBoard(9, "people");
    const all = board.map((c) => c.id);
    const glasses = splitCandidates(all, board, getQuestion("people", "glasses:yes")!);
    const either = splitCandidates(all, board, getQuestion("people", "glasses:yes|earrings:yes")!);
    expect(either.yes).toBeGreaterThanOrEqual(glasses.yes);
  });

  it("the engine accepts compound questions and filters with them", () => {
    const engine = new GameEngine(() => 0.6);
    engine.join("a", "a");
    engine.join("b", "b");
    engine.start("a", 0);
    const actor = engine.turnPlayerId;
    const target = actor === "a" ? "b" : "a";
    const id = "glasses:yes|facialHair:beard";
    expect(engine.ask(actor, target, "glasses:yes&glasses:yes", 0)).toBe(false);
    expect(engine.ask(actor, target, id, 0)).toBe(true);
    const state = engine.publicState();
    const board = generateBoard(state.seed, "people");
    const question = getQuestion("people", id)!;
    const answer = answerQuestion(question, board[engine.secretOf(target)!]!);
    expect(state.log.at(-1)).toMatchObject({ kind: "ask", questionId: id, answer });
    for (const c of state.players.find((p) => p.id === target)!.candidates) {
      expect(answerQuestion(question, board[c]!)).toBe(answer);
    }
  });
});
