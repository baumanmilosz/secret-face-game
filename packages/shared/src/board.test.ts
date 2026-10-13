import { describe, expect, it } from "vitest";
import { BOARD_SIZE, generateBoard, isBalanced } from "./board.ts";
import { QUESTIONS, answerQuestion, filterCandidates } from "./questions.ts";

describe("generateBoard", () => {
  it("is deterministic for a seed", () => {
    expect(generateBoard(42)).toEqual(generateBoard(42));
  });

  it("creates unique, balanced boards for many seeds", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const board = generateBoard(seed);
      expect(board).toHaveLength(BOARD_SIZE);
      const keys = board.map(({ id, name, skinTone, ...traits }) => JSON.stringify(traits));
      expect(new Set(keys).size).toBe(BOARD_SIZE);
      expect(new Set(board.map((c) => c.name)).size).toBe(BOARD_SIZE);
      expect(isBalanced(board)).toBe(true);
    }
  });

  it("never puts headwear on bald characters", () => {
    for (let seed = 1; seed <= 100; seed++) {
      for (const c of generateBoard(seed)) {
        if (c.hairStyle === "bald") expect(c.headwear).toBe("none");
      }
    }
  });
});

describe("questions", () => {
  it("have unique ids", () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  });

  it("filtering always keeps the secret character", () => {
    const board = generateBoard(7);
    const all = board.map((c) => c.id);
    for (const secret of board) {
      for (const question of QUESTIONS) {
        const answer = answerQuestion(question, secret);
        expect(filterCandidates(all, board, question, answer)).toContain(secret.id);
      }
    }
  });
});
