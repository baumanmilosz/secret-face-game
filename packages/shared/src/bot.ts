import { questionsFor, splitCandidates } from "./questions.ts";
import type { PublicState } from "./engine.ts";
import type { Character } from "./themes/index.ts";

export const BOT_NAMES = ["Robo", "Bitek", "Czip", "Zębatka", "Tranzystor"] as const;

export type BotMove =
  | { type: "ask"; targetId: string; questionId: string }
  | { type: "guess"; targetId: string; characterId: number };

/** Shannon entropy (bits) of a YES/NO split: 1 bit is a perfect half-half question. */
export function splitEntropy(yes: number, no: number): number {
  const total = yes + no;
  if (yes === 0 || no === 0) return 0;
  const p = yes / total;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)]!;
}

/**
 * Chooses a move using only public information (candidates on each board), like a human would.
 * - A target narrowed to one face is guessed immediately.
 * - With two faces left it sometimes gambles on a guess (a coin flip that can end the round now).
 * - Otherwise it attacks the opponent closest to being solved with the most informative question,
 *   i.e. the one whose YES/NO split has the highest entropy.
 */
export function chooseBotMove(state: PublicState, board: readonly Character[], botId: string, rng: () => number): BotMove | null {
  const opponents = state.players.filter((p) => p.alive && p.id !== botId && p.candidates.length > 0);
  if (opponents.length === 0) return null;

  const solved = opponents.filter((p) => p.candidates.length === 1);
  if (solved.length > 0) {
    const target = pickRandom(solved, rng);
    return { type: "guess", targetId: target.id, characterId: target.candidates[0]! };
  }

  const fewest = Math.min(...opponents.map((p) => p.candidates.length));
  const target = pickRandom(opponents.filter((p) => p.candidates.length === fewest), rng);

  if (target.candidates.length === 2 && rng() < 0.5) {
    return { type: "guess", targetId: target.id, characterId: pickRandom(target.candidates, rng) };
  }

  let best = -1;
  let bestQuestions: string[] = [];
  for (const question of questionsFor(state.theme)) {
    const { yes, no } = splitCandidates(target.candidates, board, question);
    const entropy = splitEntropy(yes, no);
    if (entropy > best + 1e-9) {
      best = entropy;
      bestQuestions = [question.id];
    } else if (Math.abs(entropy - best) <= 1e-9) {
      bestQuestions.push(question.id);
    }
  }
  if (best <= 0) {
    // No question tells these faces apart (cannot happen on a board of unique faces), so guess.
    return { type: "guess", targetId: target.id, characterId: pickRandom(target.candidates, rng) };
  }
  return { type: "ask", targetId: target.id, questionId: pickRandom(bestQuestions, rng) };
}
