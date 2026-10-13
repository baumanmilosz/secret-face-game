import type { Character } from "@secret-face/shared";
import { memo } from "react";

const HAIR = { black: "#2a2626", brown: "#6b4226", blonde: "#e6c36a", red: "#c4512c", gray: "#b3b0ab" };
const SHIRT = { red: "#e0523f", blue: "#3b6fd9", green: "#3a9a5b", yellow: "#efc531", purple: "#8c52c9" };
const EYES = { brown: "#5c3418", blue: "#3a7bd0", green: "#3d8c4a" };
const INK = "#1d1a2b";

/** Procedural portrait built only from a character's traits. */
export const Avatar = memo(function Avatar({ character }: { character: Character }) {
  const hair = HAIR[character.hairColor];
  const skin = character.skinTone;
  const { hairStyle, headwear, facialHair } = character;

  return (
    <svg viewBox="0 0 100 110" role="img" aria-label={character.name} className="avatar">
      {/* long hair falls behind the shoulders */}
      {hairStyle === "long" && <path d="M24 46 Q22 86 30 96 L70 96 Q78 86 76 46 Z" fill={hair} stroke={INK} strokeWidth="2" />}

      {/* shirt + neck */}
      <path d="M14 110 Q16 84 50 82 Q84 84 86 110 Z" fill={SHIRT[character.shirtColor]} stroke={INK} strokeWidth="2.5" />
      <rect x="43" y="68" width="14" height="16" rx="4" fill={skin} stroke={INK} strokeWidth="2" />

      {/* ears + earrings */}
      <circle cx="27" cy="52" r="6" fill={skin} stroke={INK} strokeWidth="2" />
      <circle cx="73" cy="52" r="6" fill={skin} stroke={INK} strokeWidth="2" />
      {character.earrings && (
        <>
          <circle cx="27" cy="61" r="3.2" fill="#f4c542" stroke={INK} strokeWidth="1.5" />
          <circle cx="73" cy="61" r="3.2" fill="#f4c542" stroke={INK} strokeWidth="1.5" />
        </>
      )}

      {/* head */}
      <ellipse cx="50" cy="50" rx="23" ry="26" fill={skin} stroke={INK} strokeWidth="2.5" />

      {/* beard sits under the features */}
      {facialHair === "beard" && (
        <path d="M28 52 Q30 80 50 80 Q70 80 72 52 Q66 66 50 66 Q34 66 28 52 Z" fill={hair} stroke={INK} strokeWidth="2" />
      )}

      {/* eyes */}
      <circle cx="41" cy="50" r="4.2" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <circle cx="59" cy="50" r="4.2" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <circle cx="41.5" cy="50.5" r="2.4" fill={EYES[character.eyeColor]} />
      <circle cx="59.5" cy="50.5" r="2.4" fill={EYES[character.eyeColor]} />

      {/* nose + mouth */}
      <path d="M50 53 Q47 59 50 60" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M43 65 Q50 70 57 65" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {facialHair === "mustache" && (
        <path d="M40 63 Q45 58 50 62 Q55 58 60 63 Q55 65 50 63.5 Q45 65 40 63 Z" fill={hair} stroke={INK} strokeWidth="1.5" />
      )}

      {/* hair on top */}
      {hairStyle === "short" && <path d="M27 46 Q26 22 50 22 Q74 22 73 46 Q66 32 50 33 Q34 32 27 46 Z" fill={hair} stroke={INK} strokeWidth="2" />}
      {hairStyle === "long" && <path d="M26 50 Q24 21 50 21 Q76 21 74 50 Q70 32 50 32 Q30 32 26 50 Z" fill={hair} stroke={INK} strokeWidth="2" />}
      {hairStyle === "curly" && (
        <g fill={hair} stroke={INK} strokeWidth="2">
          {[[30, 36], [36, 27], [46, 23], [56, 23], [65, 27], [71, 36], [27, 45], [73, 45]].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="8" />
          ))}
        </g>
      )}
      {hairStyle === "bald" && <path d="M38 30 Q44 27 49 28" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" />}

      {/* headwear */}
      {headwear === "cap" && (
        <g stroke={INK} strokeWidth="2.2">
          <path d="M27 40 Q27 18 50 18 Q73 18 73 40 Z" fill="#2f2c46" />
          <path d="M50 40 L86 40 Q84 46 72 45 L50 44 Z" fill="#2f2c46" />
          <circle cx="50" cy="19" r="2" fill="#f4c542" />
        </g>
      )}
      {headwear === "beanie" && (
        <g stroke={INK} strokeWidth="2.2">
          <path d="M26 40 Q26 14 50 14 Q74 14 74 40 Z" fill="#e0523f" />
          <rect x="24" y="35" width="52" height="9" rx="4" fill="#f2efe6" />
          <circle cx="50" cy="12" r="5" fill="#f2efe6" />
        </g>
      )}

      {/* glasses on top of everything on the face */}
      {character.glasses && (
        <g fill="none" stroke={INK} strokeWidth="2.2">
          <circle cx="41" cy="50" r="7" />
          <circle cx="59" cy="50" r="7" />
          <path d="M48 50 L52 50 M34 49 L27 47 M66 49 L73 47" />
        </g>
      )}
    </svg>
  );
});
