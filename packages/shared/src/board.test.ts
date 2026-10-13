import { describe, expect, it } from "vitest";
import { BOARD_SIZE, generateBoard, isBalanced } from "./board.ts";
import { answerQuestion, filterCandidates, isUseful, questionsFor, splitCandidates } from "./questions.ts";
import { THEMES, getTheme } from "./themes/index.ts";

describe.each(THEMES.map((t) => [t.id]))("theme %s", (themeId) => {
  const theme = getTheme(themeId);
  const questions = questionsFor(themeId);

  it("is well formed", () => {
    expect(new Set(theme.names).size).toBe(theme.names.length);
    expect(theme.names.length).toBeGreaterThanOrEqual(BOARD_SIZE);
    expect(new Set(theme.traits.map((t) => t.key)).size).toBe(theme.traits.length);
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    expect(questions.length).toBeGreaterThanOrEqual(10);
    for (const q of questions) expect(q.label).toMatch(/^Czy .+\?$/);
  });

  it("generates deterministic, unique, valid and balanced boards", () => {
    expect(generateBoard(42, themeId)).toEqual(generateBoard(42, themeId));
    for (let seed = 1; seed <= 60; seed++) {
      const board = generateBoard(seed, themeId);
      expect(board).toHaveLength(BOARD_SIZE);
      expect(new Set(board.map((c) => JSON.stringify(c.traits))).size).toBe(BOARD_SIZE);
      expect(new Set(board.map((c) => c.name)).size).toBe(BOARD_SIZE);
      expect(isBalanced(board, themeId)).toBe(true);
      for (const c of board) {
        expect(theme.isValid?.(c.traits) ?? true).toBe(true);
        for (const trait of theme.traits) expect(trait.values.map((v) => v.id)).toContain(c.traits[trait.key]);
      }
    }
  });

  it("filtering is consistent and never drops the true secret", () => {
    const board = generateBoard(7, themeId);
    const all = board.map((c) => c.id);
    for (const question of questions) {
      const split = splitCandidates(all, board, question);
      expect(isUseful(split)).toBe(true);
      expect(filterCandidates(all, board, question, true)).toHaveLength(split.yes);
    }
    for (const secret of board) {
      for (const question of questions) {
        expect(filterCandidates(all, board, question, answerQuestion(question, secret))).toContain(secret.id);
      }
    }
  });
});

it("people boards never put headwear on bald characters", () => {
  for (let seed = 1; seed <= 100; seed++) {
    for (const c of generateBoard(seed, "people")) {
      if (c.traits.hairStyle === "bald") expect(c.traits.headwear).toBe("none");
    }
  }
});

it("a single candidate makes every question useless", () => {
  const board = generateBoard(3, "robots");
  expect(isUseful(splitCandidates([board[0]!.id], board, questionsFor("robots")[0]!))).toBe(false);
});
