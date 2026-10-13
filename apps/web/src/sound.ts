/** Tiny synthesized sound effects: no audio files, no licensing, ~0 KB. */

export type SoundName = "turn" | "yes" | "no" | "hit" | "miss" | "win" | "lose";

type Note = [frequency: number, start: number, duration: number];

const SOUNDS: Record<SoundName, { wave: OscillatorType; notes: Note[]; volume: number }> = {
  turn: { wave: "triangle", volume: 0.25, notes: [[660, 0, 0.12], [880, 0.12, 0.18]] },
  yes: { wave: "sine", volume: 0.22, notes: [[523, 0, 0.1], [784, 0.1, 0.16]] },
  no: { wave: "sine", volume: 0.22, notes: [[392, 0, 0.12], [262, 0.12, 0.2]] },
  hit: { wave: "square", volume: 0.12, notes: [[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.08], [1047, 0.24, 0.25]] },
  miss: { wave: "sawtooth", volume: 0.1, notes: [[180, 0, 0.18], [140, 0.18, 0.25]] },
  win: { wave: "triangle", volume: 0.25, notes: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4]] },
  lose: { wave: "triangle", volume: 0.2, notes: [[392, 0, 0.2], [330, 0.2, 0.2], [262, 0.4, 0.4]] },
};

const MUTE_KEY = "secret-face:muted";
let context: AudioContext | null = null;

export function isMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // Preference just won't persist.
  }
}

export function playSound(name: SoundName) {
  if (isMuted() || typeof AudioContext === "undefined") return;
  try {
    context ??= new AudioContext();
    // Browsers start the context suspended until a user gesture; any tap in the game resumes it.
    if (context.state === "suspended") void context.resume();
    const { wave, notes, volume } = SOUNDS[name];
    const now = context.currentTime;
    for (const [frequency, start, duration] of notes) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = wave;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(volume, now + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(gain).connect(context.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    }
  } catch {
    // Audio is a nice-to-have; never break the game over it.
  }
}
