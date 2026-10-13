import type { Character } from "@secret-face/shared";
import { GOLD, HAIR, INK, PAINT, PAPER } from "./palette.ts";

export function PirateAvatar({ character }: { character: Character }) {
  const t = character.traits;
  const coat = PAINT[t.coatColor!]!;
  const hair = HAIR[t.hairColor!]!;
  const skin = character.look.skinTone!;

  return (
    <>
      {/* coat over a white shirt */}
      <path d="M12 110 Q14 82 50 80 Q86 82 88 110 Z" fill={coat} stroke={INK} strokeWidth="2.5" />
      <path d="M40 81 L50 104 L60 81 Z" fill={PAPER} stroke={INK} strokeWidth="1.8" />
      <circle cx="35" cy="96" r="2" fill={GOLD} />
      <circle cx="65" cy="96" r="2" fill={GOLD} />
      <rect x="44" y="68" width="12" height="14" rx="4" fill={skin} stroke={INK} strokeWidth="2" />

      {/* ears */}
      <circle cx="28" cy="54" r="5.5" fill={skin} stroke={INK} strokeWidth="2" />
      <circle cx="72" cy="54" r="5.5" fill={skin} stroke={INK} strokeWidth="2" />

      {/* head + hair */}
      <ellipse cx="50" cy="52" rx="22" ry="25" fill={skin} stroke={INK} strokeWidth="2.5" />
      <path d="M28 48 Q26 26 50 26 Q74 26 72 48 Q66 36 50 37 Q34 36 28 48 Z" fill={hair} stroke={INK} strokeWidth="2" />
      {/* side tufts keep hair colour visible under any hat */}
      <path d="M29 40 Q21 54 27 66 L33 63 Q29 52 33 42 Z" fill={hair} stroke={INK} strokeWidth="1.6" />
      <path d="M71 40 Q79 54 73 66 L67 63 Q71 52 67 42 Z" fill={hair} stroke={INK} strokeWidth="1.6" />
      {t.earring === "yes" && <circle cx="76" cy="66" r="4" fill="none" stroke={GOLD} strokeWidth="2.4" />}

      {/* beard */}
      {t.beard === "yes" && (
        <path d="M29 56 Q30 82 50 82 Q70 82 71 56 Q64 68 50 68 Q36 68 29 56 Z" fill={hair} stroke={INK} strokeWidth="2" />
      )}

      {/* eyes: a patch covers the left one */}
      {t.eyePatch === "yes" ? (
        <>
          <line x1="28" y1="42" x2="72" y2="38" stroke={INK} strokeWidth="2" />
          <ellipse cx="41" cy="51" rx="6.5" ry="5.5" fill={INK} />
        </>
      ) : (
        <circle cx="41" cy="51" r="2.8" fill={INK} />
      )}
      <circle cx="59" cy="51" r="2.8" fill={INK} />
      <path d="M50 54 Q47 60 50 61" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M43 66 Q50 71 57 66" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />

      {/* headwear */}
      {t.hat === "tricorn" && (
        <g stroke={INK} strokeWidth="2.2">
          <path d="M14 40 Q50 2 86 40 Q68 30 50 32 Q32 30 14 40 Z" fill="#2f2c3c" />
          <path d="M18 38 Q50 30 82 38" fill="none" stroke={GOLD} strokeWidth="2" />
          <circle cx="50" cy="22" r="4" fill={PAPER} strokeWidth="1.4" />
        </g>
      )}
      {t.hat === "bandana" && (
        <g stroke={INK} strokeWidth="2">
          <path d="M27 44 Q25 22 50 22 Q75 22 73 44 Q62 34 50 35 Q38 34 27 44 Z" fill="#e0523f" />
          <circle cx="42" cy="30" r="1.6" fill={PAPER} stroke="none" />
          <circle cx="54" cy="28" r="1.6" fill={PAPER} stroke="none" />
          <circle cx="63" cy="33" r="1.6" fill={PAPER} stroke="none" />
          <path d="M72 38 L84 34 L80 44 Z M72 40 L82 48 L74 48 Z" fill="#e0523f" />
        </g>
      )}

      {/* parrot on the left shoulder */}
      {t.parrot === "yes" && (
        <g stroke={INK} strokeWidth="1.6">
          <path d="M8 92 Q8 74 18 72 Q26 74 24 92 Z" fill="#3a9a5b" />
          <circle cx="18" cy="70" r="6" fill="#e0523f" />
          <path d="M22 70 L28 72 L22 75 Z" fill={GOLD} />
          <circle cx="19" cy="68.5" r="1.3" fill={INK} stroke="none" />
        </g>
      )}

      {/* hook instead of a hand */}
      {t.hook === "yes" && (
        <path d="M84 110 L84 98 Q84 88 92 88 Q99 90 95 98" fill="none" stroke="#b9c0cc" strokeWidth="4" strokeLinecap="round" />
      )}
    </>
  );
}
