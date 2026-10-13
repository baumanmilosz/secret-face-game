import type { Character } from "@secret-face/shared";
import { INK, PAINT } from "./palette.ts";

/** Face anchors differ per head shape so features stay inside the outline. */
const SHAPES = {
  square: { top: 24, eyeY: 44, mouthY: 62, boltY: 50, boltX: 24 },
  round: { top: 24, eyeY: 46, mouthY: 62, boltY: 50, boltX: 24 },
  triangle: { top: 20, eyeY: 58, mouthY: 70, boltY: 66, boltX: 28 },
} as const;

export function RobotAvatar({ character }: { character: Character }) {
  const t = character.traits;
  const body = PAINT[t.color!]!;
  const shape = SHAPES[t.headShape as keyof typeof SHAPES] ?? SHAPES.square;

  return (
    <>
      {/* body */}
      <rect x="20" y="84" width="60" height="30" rx="8" fill={body} stroke={INK} strokeWidth="2.5" />
      <circle cx="40" cy="96" r="3" fill="#7fd6e8" stroke={INK} strokeWidth="1.4" />
      <circle cx="50" cy="96" r="3" fill="#f4c542" stroke={INK} strokeWidth="1.4" />
      <circle cx="60" cy="96" r="3" fill="#e0523f" stroke={INK} strokeWidth="1.4" />
      <rect x="43" y="74" width="14" height="12" fill="#8a8f9c" stroke={INK} strokeWidth="2" />

      {/* antenna */}
      {t.antenna === "yes" && (
        <g stroke={INK} strokeWidth="2">
          <line x1="50" y1={shape.top} x2="50" y2={shape.top - 14} />
          <circle cx="50" cy={shape.top - 16} r="4" fill="#e0523f" />
        </g>
      )}

      {/* head */}
      {t.headShape === "square" && <rect x="24" y="24" width="52" height="52" rx="6" fill={body} stroke={INK} strokeWidth="2.5" />}
      {t.headShape === "round" && <circle cx="50" cy="50" r="27" fill={body} stroke={INK} strokeWidth="2.5" />}
      {t.headShape === "triangle" && <path d="M50 20 L82 78 L18 78 Z" fill={body} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />}

      {/* bolts */}
      {t.bolts === "yes" && (
        <g stroke={INK} strokeWidth="1.6">
          <circle cx={shape.boltX} cy={shape.boltY} r="4" fill="#8a8f9c" />
          <circle cx={100 - shape.boltX} cy={shape.boltY} r="4" fill="#8a8f9c" />
          <line x1={shape.boltX - 2} y1={shape.boltY} x2={shape.boltX + 2} y2={shape.boltY} />
          <line x1={98 - shape.boltX} y1={shape.boltY} x2={102 - shape.boltX} y2={shape.boltY} />
        </g>
      )}

      {/* eyes */}
      {t.eyes === "two" && (
        <g stroke={INK} strokeWidth="1.8">
          <circle cx="40" cy={shape.eyeY} r="6" fill="#fff" />
          <circle cx="60" cy={shape.eyeY} r="6" fill="#fff" />
          <circle cx="40" cy={shape.eyeY} r="2.6" fill={INK} />
          <circle cx="60" cy={shape.eyeY} r="2.6" fill={INK} />
        </g>
      )}
      {t.eyes === "one" && (
        <g stroke={INK} strokeWidth="1.8">
          <circle cx="50" cy={shape.eyeY} r="9" fill="#fff" />
          <circle cx="50" cy={shape.eyeY} r="4" fill="#e0523f" />
        </g>
      )}
      {t.eyes === "visor" && (
        <g>
          <rect x="31" y={shape.eyeY - 5} width="38" height="10" rx="5" fill={INK} />
          <line x1="35" y1={shape.eyeY} x2="65" y2={shape.eyeY} stroke="#7fd6e8" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* mouth */}
      {t.mouth === "grill" && (
        <g stroke={INK} strokeWidth="1.6">
          <rect x="38" y={shape.mouthY - 4} width="24" height="8" rx="2" fill="#e8e8ee" />
          {[44, 50, 56].map((x) => (
            <line key={x} x1={x} y1={shape.mouthY - 4} x2={x} y2={shape.mouthY + 4} />
          ))}
        </g>
      )}
      {t.mouth === "smile" && (
        <path d={`M40 ${shape.mouthY - 3} Q50 ${shape.mouthY + 6} 60 ${shape.mouthY - 3}`} fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      )}
    </>
  );
}
