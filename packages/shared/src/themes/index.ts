import { animals } from "./animals.ts";
import { monsters } from "./monsters.ts";
import { people } from "./people.ts";
import { pirates } from "./pirates.ts";
import { robots } from "./robots.ts";
import type { ThemeDef } from "./types.ts";
import { wizards } from "./wizards.ts";

export * from "./types.ts";

export const THEMES: readonly ThemeDef[] = [people, wizards, pirates, robots, monsters, animals];
export const DEFAULT_THEME = people.id;

const BY_ID = new Map(THEMES.map((theme) => [theme.id, theme]));

export function isThemeId(value: unknown): value is string {
  return typeof value === "string" && BY_ID.has(value);
}

export function getTheme(id: string): ThemeDef {
  return BY_ID.get(id) ?? people;
}
