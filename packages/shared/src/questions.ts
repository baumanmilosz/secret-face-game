import type { Character, TraitKey, Traits } from "./traits.ts";

export interface Question {
  id: string;
  trait: TraitKey;
  value: Traits[TraitKey];
  /** Polish UI label. */
  label: string;
  group: string;
}

const q = (trait: TraitKey, value: Traits[TraitKey], label: string, group: string): Question => ({
  id: `${trait}:${String(value)}`,
  trait,
  value,
  label,
  group,
});

export const QUESTIONS: readonly Question[] = [
  q("hairColor", "black", "Czy ma czarne włosy?", "Włosy"),
  q("hairColor", "brown", "Czy ma brązowe włosy?", "Włosy"),
  q("hairColor", "blonde", "Czy ma blond włosy?", "Włosy"),
  q("hairColor", "red", "Czy ma rude włosy?", "Włosy"),
  q("hairColor", "gray", "Czy ma siwe włosy?", "Włosy"),
  q("hairStyle", "short", "Czy ma krótkie włosy?", "Fryzura"),
  q("hairStyle", "long", "Czy ma długie włosy?", "Fryzura"),
  q("hairStyle", "curly", "Czy ma kręcone włosy?", "Fryzura"),
  q("hairStyle", "bald", "Czy jest łysy/łysa?", "Fryzura"),
  q("glasses", true, "Czy nosi okulary?", "Dodatki"),
  q("earrings", true, "Czy ma kolczyki?", "Dodatki"),
  q("headwear", "cap", "Czy ma czapkę z daszkiem?", "Dodatki"),
  q("headwear", "beanie", "Czy ma czapkę zimową?", "Dodatki"),
  q("headwear", "none", "Czy ma odkrytą głowę?", "Dodatki"),
  q("facialHair", "beard", "Czy ma brodę?", "Zarost"),
  q("facialHair", "mustache", "Czy ma wąsy?", "Zarost"),
  q("facialHair", "none", "Czy jest bez zarostu?", "Zarost"),
  q("shirtColor", "red", "Czy ma czerwoną koszulkę?", "Koszulka"),
  q("shirtColor", "blue", "Czy ma niebieską koszulkę?", "Koszulka"),
  q("shirtColor", "green", "Czy ma zieloną koszulkę?", "Koszulka"),
  q("shirtColor", "yellow", "Czy ma żółtą koszulkę?", "Koszulka"),
  q("shirtColor", "purple", "Czy ma fioletową koszulkę?", "Koszulka"),
  q("eyeColor", "brown", "Czy ma brązowe oczy?", "Oczy"),
  q("eyeColor", "blue", "Czy ma niebieskie oczy?", "Oczy"),
  q("eyeColor", "green", "Czy ma zielone oczy?", "Oczy"),
];

const BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));

export function getQuestion(id: string): Question | undefined {
  return BY_ID.get(id);
}

export function answerQuestion(question: Question, character: Character): boolean {
  return character[question.trait] === question.value;
}

/** How a question would split the candidates: `yes` match it, `no` do not. */
export function splitCandidates(
  candidates: readonly number[],
  board: readonly Character[],
  question: Question,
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
  question: Question,
  answer: boolean,
): number[] {
  return candidates.filter((id) => answerQuestion(question, board[id]!) === answer);
}
