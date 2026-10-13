import type { Character } from "@secret-face/shared";
import { GOLD, HAIR, INK, PAINT } from "./palette.ts";

function Star({ x, y, r = 3.5 }: { x: number; y: number; r?: number }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? r : r * 0.45;
    return `${x + radius * Math.cos(angle)},${y + radius * Math.sin(angle)}`;
  }).join(" ");
  return <polygon points={points} fill={GOLD} stroke={INK} strokeWidth="0.8" />;
}

export function WizardAvatar({ character }: { character: Character }) {
  const t = character.traits;
  const robe = PAINT[t.robeColor!]!;
  const hair = HAIR[t.hairColor!]!;
  const skin = character.look.skinTone!;
  const stars = t.stars === "yes";

  return (
    <>
      {/* hood sits behind the head */}
      {t.hat === "hood" && <path d="M20 80 Q14 18 50 16 Q86 18 80 80 Z" fill={robe} stroke={INK} strokeWidth="2.5" />}

      {/* robe */}
      <path d="M8 110 Q12 78 50 76 Q88 78 92 110 Z" fill={robe} stroke={INK} strokeWidth="2.5" />
      <path d="M40 78 L50 96 L60 78" fill="none" stroke={INK} strokeWidth="2" />
      {stars && (
        <>
          <Star x={24} y={98} />
          <Star x={74} y={96} />
          <Star x={50} y={105} r={3} />
        </>
      )}

      {/* side locks keep hair colour visible under any hat */}
      <path d="M27 42 Q22 62 30 72 L34 69 Q30 58 32 44 Z" fill={hair} stroke={INK} strokeWidth="1.8" />
      <path d="M73 42 Q78 62 70 72 L66 69 Q70 58 68 44 Z" fill={hair} stroke={INK} strokeWidth="1.8" />

      {/* head */}
      <ellipse cx="50" cy="52" rx="21" ry="24" fill={skin} stroke={INK} strokeWidth="2.5" />
      {t.hat !== "hood" && (
        <path d="M29 46 Q28 28 50 28 Q72 28 71 46 Q64 36 50 37 Q36 36 29 46 Z" fill={hair} stroke={INK} strokeWidth="2" />
      )}

      {/* beard under the face features */}
      {t.beard === "yes" && (
        <path d="M31 58 Q33 100 50 102 Q67 100 69 58 Q62 70 50 70 Q38 70 31 58 Z" fill={hair} stroke={INK} strokeWidth="2" />
      )}

      {/* face */}
      <circle cx="42" cy="50" r="2.6" fill={INK} />
      <circle cx="58" cy="50" r="2.6" fill={INK} />
      <path d="M50 53 Q47 58 50 59" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M44 64 Q50 68 56 64" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />

      {/* hood rim over the forehead */}
      {t.hat === "hood" && <path d="M27 46 Q50 18 73 46" fill="none" stroke={robe} strokeWidth="7" strokeLinecap="round" />}

      {/* pointed hat */}
      {t.hat === "pointed" && (
        <g stroke={INK} strokeWidth="2.2">
          <path d="M31 34 L56 1 L69 34 Z" fill={robe} />
          <ellipse cx="50" cy="34" rx="29" ry="6" fill={robe} />
          {stars && <Star x={55} y={18} r={4} />}
        </g>
      )}

      {/* pet on the left shoulder */}
      {t.pet === "owl" && (
        <g stroke={INK} strokeWidth="1.6">
          <ellipse cx="17" cy="82" rx="10" ry="12" fill="#9a6b3f" />
          <circle cx="13" cy="79" r="4" fill="#fff" />
          <circle cx="21" cy="79" r="4" fill="#fff" />
          <circle cx="13" cy="79" r="1.6" fill={INK} />
          <circle cx="21" cy="79" r="1.6" fill={INK} />
          <path d="M16 84 L17 87 L18 84 Z" fill={GOLD} />
        </g>
      )}
      {t.pet === "cat" && (
        <g stroke={INK} strokeWidth="1.6">
          <path d="M8 76 L10 66 L15 72 L19 72 L24 66 L26 76 Q26 88 17 88 Q8 88 8 76 Z" fill="#2f2c3c" />
          <circle cx="13" cy="78" r="1.8" fill={GOLD} stroke="none" />
          <circle cx="21" cy="78" r="1.8" fill={GOLD} stroke="none" />
        </g>
      )}
      {t.pet === "toad" && (
        <g stroke={INK} strokeWidth="1.6">
          <ellipse cx="17" cy="86" rx="11" ry="7" fill="#6c9a3c" />
          <circle cx="12" cy="80" r="3.5" fill="#6c9a3c" />
          <circle cx="22" cy="80" r="3.5" fill="#6c9a3c" />
          <circle cx="12" cy="80" r="1.4" fill={INK} stroke="none" />
          <circle cx="22" cy="80" r="1.4" fill={INK} stroke="none" />
        </g>
      )}

      {/* item in the right hand */}
      {t.item === "wand" && (
        <g>
          <line x1="76" y1="108" x2="92" y2="80" stroke="#6b4226" strokeWidth="3.5" strokeLinecap="round" />
          <Star x={93} y={77} r={4} />
        </g>
      )}
      {t.item === "staff" && (
        <g stroke={INK} strokeWidth="1.8">
          <line x1="86" y1="110" x2="86" y2="44" stroke="#6b4226" strokeWidth="4" strokeLinecap="round" />
          <circle cx="86" cy="40" r="6" fill="#7fd6e8" />
        </g>
      )}
      {t.item === "book" && (
        <g stroke={INK} strokeWidth="1.8">
          <rect x="70" y="88" width="22" height="17" rx="2" fill="#7a3b2e" />
          <line x1="81" y1="88" x2="81" y2="105" />
          <rect x="74" y="92" width="5" height="2" fill={GOLD} stroke="none" />
        </g>
      )}
    </>
  );
}
