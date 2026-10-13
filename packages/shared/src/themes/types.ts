export interface TraitValue {
  id: string;
  /** Polish label used in Scan results, e.g. "rude". */
  label: string;
  /** Polish YES/NO question for this value. Values without one cannot be asked about. */
  question?: string;
  /** Relative chance of this value when generating a board. Defaults to 1. */
  weight?: number;
}

export interface TraitDef {
  key: string;
  /** Polish label, also used as the question group, e.g. "Kolor włosów". */
  label: string;
  values: readonly TraitValue[];
}

export type TraitValues = Record<string, string>;

export interface ThemeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
  /** At least BOARD_SIZE unique names. */
  names: readonly string[];
  traits: readonly TraitDef[];
  /** Visual-only attributes picked at random; never part of a question. */
  look?: Readonly<Record<string, readonly string[]>>;
  /** Rejects combinations that could not be drawn or would be ambiguous. */
  isValid?: (traits: TraitValues) => boolean;
}

export interface Character {
  id: number;
  name: string;
  traits: TraitValues;
  look: Record<string, string>;
}

/** Shorthand for a trait whose only askable value is "yes". */
export function yesNo(key: string, label: string, question: string, yesWeight: number): TraitDef {
  return {
    key,
    label,
    values: [
      { id: "yes", label: "tak", question, weight: yesWeight },
      { id: "no", label: "nie", weight: 1 - yesWeight },
    ],
  };
}
