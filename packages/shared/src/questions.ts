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

export type CompoundOp = "and" | "or";

/** Two simple questions joined with AND / OR, asked as one. */
export interface CompoundQuestion {
  id: string;
  label: string;
  op: CompoundOp;
  parts: readonly [Question, Question];
}

export type AnyQuestion = Question | CompoundQuestion;

const OP_SYMBOL: Record<CompoundOp, string> = { and: "&", or: "|" };
const OP_WORD: Record<CompoundOp, string> = { and: "i", or: "albo" };

export function compoundId(first: string, op: CompoundOp, second: string): string {
  return `${first}${OP_SYMBOL[op]}${second}`;
}

/** "Czy nosi okulary?" + "Czy ma brodę?" → "Czy nosi okulary i ma brodę?" (every label starts with "Czy "). */
function compoundLabel(op: CompoundOp, first: Question, second: Question): string {
  return `${first.label.replace(/\?$/, "")} ${OP_WORD[op]} ${second.label.replace(/^Czy /, "")}`;
}

/**
 * Builds a compound question if the combination is meaningful:
 * two different questions, and AND only across different traits (one trait cannot have two values).
 */
export function buildCompound(themeId: string, first: string, op: CompoundOp, second: string): CompoundQuestion | undefined {
  const a = getSimpleQuestion(themeId, first);
  const b = getSimpleQuestion(themeId, second);
  if (!a || !b || a.id === b.id || (op === "and" && a.trait === b.trait)) return undefined;
  return { id: compoundId(a.id, op, b.id), label: compoundLabel(op, a, b), op, parts: [a, b] };
}

export function isCompound(question: AnyQuestion): question is CompoundQuestion {
  return "parts" in question;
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

function getSimpleQuestion(themeId: string, id: string): Question | undefined {
  return questionsFor(themeId).find((question) => question.id === id);
}

/** Resolves a simple id ("glasses:yes") or a compound one ("glasses:yes&beard:yes", "a|b"). */
export function getQuestion(themeId: string, id: string): AnyQuestion | undefined {
  for (const op of ["and", "or"] as const) {
    const parts = id.split(OP_SYMBOL[op]);
    if (parts.length === 2) return buildCompound(themeId, parts[0]!, op, parts[1]!);
  }
  return getSimpleQuestion(themeId, id);
}

type Askable = AnyQuestion | Pick<Question, "trait" | "value">;

export function answerQuestion(question: Askable, character: Character): boolean {
  if ("parts" in question) {
    const [a, b] = question.parts.map((part) => answerQuestion(part, character));
    return question.op === "and" ? a! && b! : a! || b!;
  }
  return character.traits[question.trait] === question.value;
}

/** How a question would split the candidates: `yes` match it, `no` do not. */
export function splitCandidates(
  candidates: readonly number[],
  board: readonly Character[],
  question: Askable,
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
  question: Askable,
  answer: boolean,
): number[] {
  return candidates.filter((id) => answerQuestion(question, board[id]!) === answer);
}

/** Polish labels for a theme's trait and one of its values (Scan results, log). */
export function traitLabels(theme: ThemeDef, trait: string, value?: string): { trait: string; value: string } {
  const def = theme.traits.find((t) => t.key === trait);
  return { trait: def?.label ?? trait, value: def?.values.find((v) => v.id === value)?.label ?? value ?? "" };
}
