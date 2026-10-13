import { QUESTIONS, answerQuestion } from "./questions.ts";
import {
  EYE_COLORS,
  FACIAL_HAIR,
  HAIR_COLORS,
  HAIR_STYLES,
  SHIRT_COLORS,
  SKIN_TONES,
  type Character,
  type Traits,
} from "./traits.ts";

export const BOARD_SIZE = 24;
/** Every question must match at least this many characters, and miss at least this many. */
const MIN_SPLIT = 2;

const NAMES = [
  "Ada", "Bartek", "Celina", "Darek", "Ewa", "Filip", "Gosia", "Henryk", "Iga", "Jacek",
  "Kasia", "Leon", "Magda", "Norbert", "Ola", "Paweł", "Roksana", "Szymon", "Tola", "Urszula",
  "Wiktor", "Zuza", "Adam", "Bogna", "Czarek", "Dominika", "Emil", "Felicja", "Gustaw", "Hania",
  "Igor", "Julia", "Kuba", "Lena", "Marek", "Nina", "Oskar", "Patrycja", "Radek", "Sara",
];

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

function randomTraits(rng: () => number): Traits {
  const hairStyle = rng() < 0.12 ? "bald" : pick(rng, HAIR_STYLES.filter((s) => s !== "bald"));
  return {
    hairColor: pick(rng, HAIR_COLORS),
    hairStyle,
    glasses: rng() < 0.35,
    // A hat would hide baldness, so bald characters never wear one.
    headwear: hairStyle === "bald" ? "none" : rng() < 0.6 ? "none" : pick(rng, ["cap", "beanie"] as const),
    facialHair: rng() < 0.55 ? "none" : pick(rng, FACIAL_HAIR.filter((f) => f !== "none")),
    earrings: rng() < 0.3,
    shirtColor: pick(rng, SHIRT_COLORS),
    eyeColor: pick(rng, EYE_COLORS),
  };
}

const traitsKey = (t: Traits) => JSON.stringify(t);

export function isBalanced(board: readonly Character[]): boolean {
  return QUESTIONS.every((question) => {
    const matches = board.filter((c) => answerQuestion(question, c)).length;
    return matches >= MIN_SPLIT && board.length - matches >= MIN_SPLIT;
  });
}

/** Generates a board of unique characters where every question is meaningful. */
export function generateBoard(seed: number, size = BOARD_SIZE): Character[] {
  const rng = createRng(seed);
  for (let attempt = 0; attempt < 500; attempt++) {
    const seen = new Set<string>();
    const traits: Traits[] = [];
    while (traits.length < size) {
      const t = randomTraits(rng);
      const key = traitsKey(t);
      if (!seen.has(key)) {
        seen.add(key);
        traits.push(t);
      }
    }
    const names = shuffle(rng, NAMES).slice(0, size);
    const board = traits.map((t, id) => ({ ...t, id, name: names[id]!, skinTone: pick(rng, SKIN_TONES) }));
    if (isBalanced(board)) return board;
  }
  throw new Error(`Could not generate a balanced board for seed ${seed}`);
}
