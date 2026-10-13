import type { Character } from "@secret-face/shared";
import { memo, type ComponentType } from "react";
import { AnimalAvatar } from "./avatars/Animal.tsx";
import { MonsterAvatar } from "./avatars/Monster.tsx";
import { PeopleAvatar } from "./avatars/People.tsx";
import { PirateAvatar } from "./avatars/Pirate.tsx";
import { RobotAvatar } from "./avatars/Robot.tsx";
import { WizardAvatar } from "./avatars/Wizard.tsx";

const RENDERERS: Record<string, ComponentType<{ character: Character }>> = {
  people: PeopleAvatar,
  wizards: WizardAvatar,
  pirates: PirateAvatar,
  robots: RobotAvatar,
  monsters: MonsterAvatar,
  animals: AnimalAvatar,
};

/** Procedural portrait built only from a character's traits, drawn in the board's theme. */
export const Avatar = memo(function Avatar({ character, theme }: { character: Character; theme: string }) {
  const Renderer = RENDERERS[theme] ?? PeopleAvatar;
  return (
    <svg viewBox="0 0 100 110" role="img" aria-label={character.name} className="avatar">
      <Renderer character={character} />
    </svg>
  );
});
