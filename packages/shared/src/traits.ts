export const HAIR_COLORS = ["black", "brown", "blonde", "red", "gray"] as const;
export const HAIR_STYLES = ["short", "long", "curly", "bald"] as const;
export const HEADWEAR = ["none", "cap", "beanie"] as const;
export const FACIAL_HAIR = ["none", "beard", "mustache"] as const;
export const SHIRT_COLORS = ["red", "blue", "green", "yellow", "purple"] as const;
export const EYE_COLORS = ["brown", "blue", "green"] as const;
/** Visual only: never part of a question. */
export const SKIN_TONES = ["#f6d3b3", "#e8b98f", "#c98e62", "#9c6644", "#6b4430"] as const;

export type HairColor = (typeof HAIR_COLORS)[number];
export type HairStyle = (typeof HAIR_STYLES)[number];
export type Headwear = (typeof HEADWEAR)[number];
export type FacialHair = (typeof FACIAL_HAIR)[number];
export type ShirtColor = (typeof SHIRT_COLORS)[number];
export type EyeColor = (typeof EYE_COLORS)[number];

export interface Traits {
  hairColor: HairColor;
  hairStyle: HairStyle;
  glasses: boolean;
  headwear: Headwear;
  facialHair: FacialHair;
  earrings: boolean;
  shirtColor: ShirtColor;
  eyeColor: EyeColor;
}

export interface Character extends Traits {
  id: number;
  name: string;
  skinTone: string;
}

export type TraitKey = keyof Traits;
