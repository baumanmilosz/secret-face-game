import type { Character } from "@secret-face/shared";
import { FUR, INK, PAINT, PAPER } from "./palette.ts";

function Ears({ species, fur }: { species: string; fur: string }) {
  const props = { fill: fur, stroke: INK, strokeWidth: 2.4 };
  switch (species) {
    case "cat":
      return (
        <>
          <path d="M26 46 L28 18 L46 36 Z" {...props} />
          <path d="M74 46 L72 18 L54 36 Z" {...props} />
          <path d="M30 38 L31 26 L39 34 Z M70 38 L69 26 L61 34 Z" fill="#f2b8c6" />
        </>
      );
    case "rabbit":
      return (
        <>
          <ellipse cx="38" cy="18" rx="7" ry="20" {...props} />
          <ellipse cx="62" cy="18" rx="7" ry="20" {...props} />
          <ellipse cx="38" cy="18" rx="3" ry="13" fill="#f2b8c6" />
          <ellipse cx="62" cy="18" rx="3" ry="13" fill="#f2b8c6" />
        </>
      );
    case "bear":
      return (
        <>
          <circle cx="30" cy="34" r="10" {...props} />
          <circle cx="70" cy="34" r="10" {...props} />
          <circle cx="30" cy="34" r="4.5" fill={INK} opacity="0.25" />
          <circle cx="70" cy="34" r="4.5" fill={INK} opacity="0.25" />
        </>
      );
    default:
      return null; // dog ears hang in front of the head, drawn later
  }
}

export function AnimalAvatar({ character }: { character: Character }) {
  const t = character.traits;
  const fur = FUR[t.furColor!]!;
  const species = t.species!;

  return (
    <>
      {/* shoulders */}
      <path d="M16 110 Q18 84 50 82 Q82 84 84 110 Z" fill={fur} stroke={INK} strokeWidth="2.5" />

      <Ears species={species} fur={fur} />

      {/* head */}
      <ellipse cx="50" cy="56" rx="27" ry="25" fill={fur} stroke={INK} strokeWidth="2.5" />
      {t.spots === "yes" && (
        // Light patches on dark fur, dark patches on everything else, so spots are always visible.
        <g fill={t.furColor === "black" ? PAPER : INK} opacity={t.furColor === "black" ? 0.55 : 0.28}>
          <ellipse cx="62" cy="49" rx="9" ry="8" />
          <ellipse cx="34" cy="70" rx="5" ry="4" />
          <ellipse cx="30" cy="98" rx="6" ry="5" />
        </g>
      )}

      {/* floppy dog ears */}
      {species === "dog" && (
        <g fill={fur} stroke={INK} strokeWidth="2.4">
          <path d="M28 38 Q14 40 16 66 Q24 70 30 58 Z" />
          <path d="M72 38 Q86 40 84 66 Q76 70 70 58 Z" />
        </g>
      )}

      {/* muzzle, eyes, nose */}
      <ellipse cx="50" cy="66" rx="13" ry="9" fill={PAPER} opacity="0.85" stroke={INK} strokeWidth="1.6" />
      <circle cx="40" cy="52" r="4.5" fill="#fff" stroke={INK} strokeWidth="1.6" />
      <circle cx="60" cy="52" r="4.5" fill="#fff" stroke={INK} strokeWidth="1.6" />
      <circle cx="40.5" cy="52.5" r="2.5" fill={INK} />
      <circle cx="60.5" cy="52.5" r="2.5" fill={INK} />
      <path d="M46 61 L54 61 L50 65.5 Z" fill={INK} />
      <path d="M50 65.5 L50 69 M50 69 Q46 72 43 69 M50 69 Q54 72 57 69" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      {species === "cat" && (
        <g stroke={INK} strokeWidth="1.2">
          <line x1="36" y1="64" x2="24" y2="62" />
          <line x1="36" y1="67" x2="24" y2="69" />
          <line x1="64" y1="64" x2="76" y2="62" />
          <line x1="64" y1="67" x2="76" y2="69" />
        </g>
      )}
      {species === "rabbit" && <rect x="47" y="70" width="6" height="5" fill={PAPER} stroke={INK} strokeWidth="1.2" />}

      {/* collar with a tag */}
      {t.collar !== "none" && (
        <g stroke={INK} strokeWidth="2">
          <path d="M28 82 Q50 92 72 82 L72 88 Q50 98 28 88 Z" fill={PAINT[t.collar!]} />
          <circle cx="50" cy="96" r="3.5" fill="#f4c542" />
        </g>
      )}

      {/* accessory */}
      {t.accessory === "bow" && (
        <g stroke={INK} strokeWidth="1.8" fill="#e86fa8">
          <path d="M66 30 L58 22 L58 38 Z" />
          <path d="M66 30 L74 22 L74 38 Z" />
          <circle cx="66" cy="30" r="3" />
        </g>
      )}
      {t.accessory === "glasses" && (
        <g fill="none" stroke={INK} strokeWidth="2.2">
          <circle cx="40" cy="52" r="7.5" />
          <circle cx="60" cy="52" r="7.5" />
          <line x1="47.5" y1="52" x2="52.5" y2="52" />
        </g>
      )}
      {t.accessory === "hat" && (
        <g stroke={INK} strokeWidth="2">
          <rect x="36" y="16" width="28" height="20" rx="2" fill="#2f2c3c" />
          <rect x="30" y="33" width="40" height="6" rx="3" fill="#2f2c3c" />
          <rect x="36" y="29" width="28" height="4" fill="#e0523f" stroke="none" />
        </g>
      )}
    </>
  );
}
