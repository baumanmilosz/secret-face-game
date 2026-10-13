import type { TraitKey } from "./traits.ts";

/** Polish UI labels for traits and their values (used by Scan results and the log). */
export const TRAIT_LABELS: Record<TraitKey, string> = {
  hairColor: "Kolor włosów",
  hairStyle: "Fryzura",
  glasses: "Okulary",
  headwear: "Nakrycie głowy",
  facialHair: "Zarost",
  earrings: "Kolczyki",
  shirtColor: "Kolor koszulki",
  eyeColor: "Kolor oczu",
};

const VALUE_LABELS: Record<string, string> = {
  black: "czarne",
  brown: "brązowe",
  blonde: "blond",
  red: "rude / czerwona",
  gray: "siwe",
  short: "krótkie",
  long: "długie",
  curly: "kręcone",
  bald: "łysy/łysa",
  none: "brak",
  cap: "czapka z daszkiem",
  beanie: "czapka zimowa",
  beard: "broda",
  mustache: "wąsy",
  blue: "niebieski",
  green: "zielony",
  yellow: "żółta",
  purple: "fioletowa",
};

export function traitValueLabel(trait: string, value: string | boolean): string {
  if (typeof value === "boolean") return value ? "tak" : "nie";
  if (trait === "hairColor" && value === "red") return "rude";
  if (trait === "shirtColor" && value === "red") return "czerwona";
  if (trait === "eyeColor" && value === "brown") return "brązowe";
  if (trait === "shirtColor" && value === "blue") return "niebieska";
  if (trait === "shirtColor" && value === "green") return "zielona";
  if (trait === "eyeColor" && value === "blue") return "niebieskie";
  if (trait === "eyeColor" && value === "green") return "zielone";
  return VALUE_LABELS[value] ?? value;
}
