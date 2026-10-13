export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const TURN_SECONDS = 60;
export const RECONNECT_SECONDS = 30;
/** Rooms with no player action for this long close their connections. */
export const IDLE_MINUTES = 20;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O, easy to read aloud

export type Phase = "lobby" | "playing" | "finished";

export type LogEntry =
  | { kind: "ask"; actorId: string; targetId: string; questionId: string; answer: boolean }
  | { kind: "guess"; actorId: string; targetId: string; characterId: number; correct: boolean }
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
  | { type: "addBot" }
  | { type: "removeBot"; playerId: string }
  | { type: "leave" };

export type JoinError = "not_found" | "started" | "full" | "invalid_session";

/** Server → client. `state` uses the shape of PublicState from the engine. */
export type ServerMessage<State = unknown> =
  | { type: "welcome"; playerId: string; token: string }
  | { type: "state"; state: State }
  | { type: "secret"; characterId: number }
  | { type: "error"; error: JoinError };

export interface CreateRoomResponse {
  code: string;
}

export function isRoomCode(value: string): boolean {
  return value.length === 4 && [...value].every((c) => ROOM_CODE_ALPHABET.includes(c));
}
