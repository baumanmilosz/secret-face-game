export const ROOM_NAME = "game";
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const TURN_SECONDS = 60;
export const RECONNECT_SECONDS = 30;

export type Phase = "lobby" | "playing" | "finished";

/** Client → server messages. */
export interface JoinOptions {
  nickname: string;
}
export interface AskMessage {
  targetId: string;
  questionId: string;
}
export interface GuessMessage {
  targetId: string;
  characterId: number;
}

/** Server → single client: your own secret. */
export interface SecretMessage {
  characterId: number;
}

export type LogEntry =
  | { kind: "ask"; actorId: string; targetId: string; questionId: string; answer: boolean }
  | { kind: "guess"; actorId: string; targetId: string; characterId: number; correct: boolean }
  | { kind: "timeout"; actorId: string }
  | { kind: "left"; actorId: string }
  | { kind: "win"; actorId: string };
