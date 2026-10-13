export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const TURN_SECONDS = 60;
export const RECONNECT_SECONDS = 30;
/** Rooms with no player action for this long close their connections. */
export const IDLE_MINUTES = 20;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O, easy to read aloud

export type Phase = "lobby" | "playing" | "finished";

/** Quick reactions players can send at any time during a game. */
export const REACTIONS = ["👍", "😂", "😮", "🤔", "😱", "🔥"] as const;
export type Reaction = (typeof REACTIONS)[number];
/** Minimum gap between two reactions from the same player. */
export const REACTION_COOLDOWN_MS = 1200;

export function isReaction(value: unknown): value is Reaction {
  return typeof value === "string" && (REACTIONS as readonly string[]).includes(value);
}

export const POWERS = ["scan", "double", "block"] as const;
export type Power = (typeof POWERS)[number];

export type LogEntry =
  | { kind: "ask"; actorId: string; targetId: string; questionId: string; answer: boolean }
  | { kind: "guess"; actorId: string; targetId: string; characterId: number; correct: boolean }
  | { kind: "scan"; actorId: string; targetId: string; trait: string; value: string }
  | { kind: "double"; actorId: string }
  | { kind: "block"; actorId: string; targetId: string }
  | { kind: "skipped"; actorId: string }
  | { kind: "timeout"; actorId: string }
  | { kind: "left"; actorId: string }
  | { kind: "win"; actorId: string };

/** Client → server, as JSON over the room WebSocket. */
export type ClientMessage =
  | { type: "join"; nickname: string }
  | { type: "resume"; playerId: string; token: string }
  | { type: "start" }
  | { type: "ask"; targetId: string; questionId: string }
  | { type: "guess"; targetId: string; characterId: number }
  | { type: "rematch" }
  | { type: "setTheme"; theme: string }
  | { type: "addBot" }
  | { type: "removeBot"; playerId: string }
  | { type: "react"; emoji: Reaction }
  | { type: "scan"; targetId: string; trait: string }
  | { type: "double" }
  | { type: "block"; targetId: string }
  | { type: "leave" };

export type JoinError = "not_found" | "started" | "full" | "invalid_session";

/** Server → client. `state` uses the shape of PublicState from the engine. */
export type ServerMessage<State = unknown> =
  | { type: "welcome"; playerId: string; token: string }
  | { type: "state"; state: State }
  | { type: "secret"; characterId: number }
  | { type: "reaction"; playerId: string; emoji: Reaction }
  | { type: "error"; error: JoinError };

export interface CreateRoomResponse {
  code: string;
}

export function isRoomCode(value: string): boolean {
  return value.length === 4 && [...value].every((c) => ROOM_CODE_ALPHABET.includes(c));
}
