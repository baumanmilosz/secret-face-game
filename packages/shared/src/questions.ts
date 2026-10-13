import { getTheme, type Character, type ThemeDef } from "./themes/index.ts";

export interface Question {
  id: string;
  trait: string;
  value: string;
  /** Polish UI label. */
  label: string;
  /** Group shown as a chip in the UI: the trait's label. */
  group: string;
}

const cache = new Map<string, Question[]>();

/** Every askable question of a theme, derived from its trait values. */
export function questionsFor(themeId: string): readonly Question[] {
  let questions = cache.get(themeId);
  if (!questions) {
    const theme = getTheme(themeId);
    questions = theme.traits.flatMap((trait) =>
      trait.values
        .filter((value) => value.question)
        .map((value) => ({
          id: `${trait.key}:${value.id}`,
          trait: trait.key,
          value: value.id,
          label: value.question!,
          group: trait.label,
        })),
    );
    cache.set(themeId, questions);
  }
  return questions;
}

export function getQuestion(themeId: string, id: string): Question | undefined {
  return questionsFor(themeId).find((question) => question.id === id);
}

export function answerQuestion(question: Pick<Question, "trait" | "value">, character: Character): boolean {
  return character.traits[question.trait] === question.value;
}

/** How a question would split the candidates: `yes` match it, `no` do not. */
export function splitCandidates(
  candidates: readonly number[],
  board: readonly Character[],
  question: Pick<Question, "trait" | "value">,
): { yes: number; no: number } {
  let yes = 0;
  for (const id of candidates) if (answerQuestion(question, board[id]!)) yes++;
  return { yes, no: candidates.length - yes };
}

/** A question is useful only if both answers are still possible. */
export function isUseful(split: { yes: number; no: number }): boolean {
  return split.yes > 0 && split.no > 0;
}

/** Candidates that stay possible after the given answer. */
export function filterCandidates(
  candidates: readonly number[],
  board: readonly Character[],
  question: Pick<Question, "trait" | "value">,
  answer: boolean,
): number[] {
  return candidates.filter((id) => answerQuestion(question, board[id]!) === answer);
}

/** Polish labels for a theme's trait and one of its values (Scan results, log). */
export function traitLabels(theme: ThemeDef, trait: string, value?: string): { trait: string; value: string } {
  const def = theme.traits.find((t) => t.key === trait);
  return { trait: def?.label ?? trait, value: def?.values.find((v) => v.id === value)?.label ?? value ?? "" };
}
