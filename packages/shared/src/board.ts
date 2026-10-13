import { answerQuestion, questionsFor } from "./questions.ts";
import { getTheme, type Character, type ThemeDef, type TraitDef, type TraitValues } from "./themes/index.ts";

export const BOARD_SIZE = 24;
/** Every question must match at least this many characters, and miss at least this many. */
const MIN_SPLIT = 2;

/** Small deterministic PRNG so a board can be rebuilt from its seed. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]!;
}

export function shuffle<T>(rng: () => number, items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function pickWeighted(rng: () => number, trait: TraitDef): string {
  const total = trait.values.reduce((sum, v) => sum + (v.weight ?? 1), 0);
  let roll = rng() * total;
  for (const value of trait.values) {
    roll -= value.weight ?? 1;
    if (roll < 0) return value.id;
  }
  return trait.values.at(-1)!.id;
}

function randomTraits(rng: () => number, theme: ThemeDef): TraitValues {
  for (;;) {
    const traits: TraitValues = {};
    for (const trait of theme.traits) traits[trait.key] = pickWeighted(rng, trait);
    if (theme.isValid?.(traits) ?? true) return traits;
  }
}

export function isBalanced(board: readonly Character[], themeId: string): boolean {
  return questionsFor(themeId).every((question) => {
    const matches = board.filter((c) => answerQuestion(question, c)).length;
    return matches >= MIN_SPLIT && board.length - matches >= MIN_SPLIT;
  });
}

/** Generates a board of unique characters where every question of the theme is meaningful. */
export function generateBoard(seed: number, themeId: string, size = BOARD_SIZE): Character[] {
  const theme = getTheme(themeId);
  const rng = createRng(seed);
  for (let attempt = 0; attempt < 1000; attempt++) {
    const seen = new Set<string>();
    const all: TraitValues[] = [];
    while (all.length < size) {
      const traits = randomTraits(rng, theme);
      const key = JSON.stringify(traits);
      if (!seen.has(key)) {
        seen.add(key);
        all.push(traits);
      }
    }
    const names = shuffle(rng, theme.names).slice(0, size);
    const board = all.map((traits, id) => {
      const look: Record<string, string> = {};
      for (const [key, options] of Object.entries(theme.look ?? {})) look[key] = pick(rng, options);
      return { id, name: names[id]!, traits, look };
    });
    if (isBalanced(board, themeId)) return board;
  }
  throw new Error(`Could not generate a balanced ${themeId} board for seed ${seed}`);
}
