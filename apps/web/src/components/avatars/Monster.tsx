import type { Character } from "@secret-face/shared";
import { INK, MONSTER, PAPER } from "./palette.ts";

function Eye({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g stroke={INK} strokeWidth="1.8">
      <circle cx={x} cy={y} r={r} fill="#fff" />
      <circle cx={x + r * 0.2} cy={y + r * 0.15} r={r * 0.45} fill={INK} />
    </g>
  );
}

export function MonsterAvatar({ character }: { character: Character }) {
  const t = character.traits;
  const skin = MONSTER[t.color!]!;

  return (
    <>
      {/* horns and antennae sit behind the head */}
      {t.horns === "yes" && (
        <g stroke={INK} strokeWidth="2" fill="#f2e8cf">
          <path d="M30 38 Q18 22 24 8 Q32 22 40 32 Z" />
          <path d="M70 38 Q82 22 76 8 Q68 22 60 32 Z" />
        </g>
      )}
      {t.antennae === "yes" && (
        <g stroke={INK} strokeWidth="2">
          <path d="M40 32 Q34 20 30 10" fill="none" />
          <path d="M60 32 Q66 20 70 10" fill="none" />
          <circle cx="30" cy="9" r="4" fill={skin} />
          <circle cx="70" cy="9" r="4" fill={skin} />
        </g>
      )}

      {/* body + head */}
      <path d="M12 110 Q14 80 50 78 Q86 80 88 110 Z" fill={skin} stroke={INK} strokeWidth="2.5" />
      <path d="M22 68 Q16 28 50 24 Q84 28 78 68 Q76 84 50 84 Q24 84 22 68 Z" fill={skin} stroke={INK} strokeWidth="2.5" />

      {/* spots */}
      {t.spots === "yes" && (
        <g fill={INK} opacity="0.18">
          <circle cx="30" cy="44" r="5" />
          <circle cx="72" cy="58" r="6" />
          <circle cx="66" cy="34" r="3.5" />
          <circle cx="26" cy="96" r="5" />
          <circle cx="74" cy="100" r="4" />
        </g>
      )}

      {/* eyes */}
      {t.eyes === "one" && <Eye x={50} y={48} r={11} />}
      {t.eyes === "two" && (
        <>
          <Eye x={39} y={48} r={7.5} />
          <Eye x={61} y={48} r={7.5} />
        </>
      )}
      {t.eyes === "three" && (
        <>
          <Eye x={35} y={50} r={6.5} />
          <Eye x={50} y={40} r={6.5} />
          <Eye x={65} y={50} r={6.5} />
        </>
      )}

      {/* mouth */}
      {t.mouth === "fangs" && (
        <g stroke={INK} strokeWidth="2">
          <path d="M34 64 Q50 78 66 64 Z" fill={INK} />
          <path d="M40 65.5 L43 72 L46 67.5 Z M54 67.5 L57 72 L60 65.5 Z" fill={PAPER} strokeWidth="1.2" />
        </g>
      )}
      {t.mouth === "smile" && <path d="M36 64 Q50 76 64 64" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />}
      {t.mouth === "tongue" && (
        <g stroke={INK} strokeWidth="2">
          <path d="M36 64 Q50 74 64 64" fill="none" strokeLinecap="round" />
          <path d="M45 68.5 Q45 78 50 78 Q55 78 55 68.5" fill="#f28aa7" />
        </g>
      )}
    </>
  );
}
