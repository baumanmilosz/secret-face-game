import type { LogEntry } from "@secret-face/shared";
import confetti from "canvas-confetti";
import { useEffect, useRef } from "react";
import { playSound } from "./sound.ts";

function celebrate(big: boolean) {
  void confetti({
    particleCount: big ? 160 : 60,
    spread: big ? 100 : 60,
    origin: { y: 0.7 },
    colors: ["#efc531", "#e0523f", "#3a9a5b", "#3b6fd9", "#f6f1e4"],
    disableForReducedMotion: true,
  });
}

/** Sounds and effects for log entries that arrive while the game screen is open. */
export function useGameFeedback(log: LogEntry[], myId: string) {
  // Entries already present on mount (e.g. after a reload) are history, not news.
  const seen = useRef(log.length);

  useEffect(() => {
    // The log is capped server-side, so fall back to the newest entry if it shrank.
    const fresh = log.length >= seen.current ? log.slice(seen.current) : log.slice(-1);
    seen.current = log.length;

    for (const entry of fresh) {
      switch (entry.kind) {
        case "ask":
          playSound(entry.answer ? "yes" : "no");
          break;
        case "guess":
          if (entry.correct) {
            playSound("hit");
            celebrate(entry.actorId === myId);
          } else {
            playSound("miss");
          }
          break;
        case "scan":
          playSound("yes");
          break;
        case "double":
          playSound("turn");
          break;
        case "block":
        case "skipped":
          playSound("no");
          break;
        case "win":
          if (entry.actorId === myId) {
            playSound("win");
            celebrate(true);
          } else {
            playSound("lose");
          }
          break;
      }
    }
  }, [log, myId]);
}
