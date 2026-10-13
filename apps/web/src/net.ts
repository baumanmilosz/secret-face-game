import type { ClientMessage, CreateRoomResponse, JoinError, PublicState, Reaction, ServerMessage } from "@secret-face/shared";
import { useCallback, useEffect, useRef, useState } from "react";

export type GameView = PublicState;
export type { PlayerState as PlayerView } from "@secret-face/shared";

/** Same origin by default; in dev Vite proxies /api to the local Worker. */
const API_BASE = (import.meta.env.VITE_SERVER_URL ?? location.origin).replace(/\/$/, "");
const SESSION_KEY = "secret-face:session";
const REACTION_VISIBLE_MS = 2500;

export interface ReactionBubble {
  key: number;
  playerId: string;
  emoji: Reaction;
}

const RECONNECT_DELAYS = [500, 1000, 2000, 3000, 5000, 5000, 5000, 5000];

interface StoredSession {
  code: string;
  playerId: string;
  token: string;
}

function readSession(): StoredSession | null {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
}

function writeSession(session: StoredSession | null) {
  try {
    if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage may be unavailable (private mode); reconnect just won't survive a reload.
  }
}

const ERROR_TEXT: Record<JoinError | "network", string> = {
  not_found: "Nie ma pokoju o takim kodzie.",
  started: "Ta gra już trwa.",
  full: "Pokój jest pełny.",
  invalid_session: "Sesja wygasła. Dołącz ponownie.",
  network: "Brak połączenia z serwerem.",
};

function socketUrl(code: string) {
  const url = new URL(`${API_BASE}/api/rooms/${code}/ws`);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.toString();
}

export function useGame() {
  const [code, setCode] = useState<string | null>(null);
  const [view, setView] = useState<GameView | null>(null);
  const [myId, setMyId] = useState("");
  const [secret, setSecret] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [reactions, setReactions] = useState<ReactionBubble[]>([]);
  const reactionKey = useRef(0);

  const socket = useRef<WebSocket | null>(null);
  const session = useRef<StoredSession | null>(null);
  const leaving = useRef(false);
  const attempt = useRef(0);
  /** Solo mode: once seated, add a bot and start right away. */
  const soloPending = useRef(false);

  const reset = useCallback((message: string | null) => {
    session.current = null;
    writeSession(null);
    socket.current = null;
    setCode(null);
    setView(null);
    setMyId("");
    setSecret(null);
    setReconnecting(false);
    setConnecting(false);
    setError(message);
  }, []);

  const connect = useCallback(
    (roomCode: string, first: ClientMessage) => {
      leaving.current = false;
      const ws = new WebSocket(socketUrl(roomCode));
      socket.current = ws;

      ws.onopen = () => ws.send(JSON.stringify(first));
      ws.onmessage = (event) => {
        const message = JSON.parse(event.data) as ServerMessage<PublicState>;
        switch (message.type) {
          case "welcome":
            attempt.current = 0;
            session.current = { code: roomCode, playerId: message.playerId, token: message.token };
            writeSession(session.current);
            setCode(roomCode);
            setMyId(message.playerId);
            setConnecting(false);
            setReconnecting(false);
            setError(null);
            if (soloPending.current) {
              soloPending.current = false;
              ws.send(JSON.stringify({ type: "addBot" } satisfies ClientMessage));
              ws.send(JSON.stringify({ type: "start" } satisfies ClientMessage));
            }
            break;
          case "state":
            setView(message.state);
            if (message.state.phase === "lobby") setSecret(null);
            break;
          case "secret":
            setSecret(message.characterId);
            break;
          case "reaction": {
            const bubble = { key: ++reactionKey.current, playerId: message.playerId, emoji: message.emoji };
            setReactions((current) => [...current, bubble]);
            setTimeout(() => setReactions((current) => current.filter((r) => r.key !== bubble.key)), REACTION_VISIBLE_MS);
            break;
          }
          case "error":
            leaving.current = true;
            reset(ERROR_TEXT[message.error]);
            break;
        }
      };
      ws.onclose = () => {
        if (socket.current !== ws || leaving.current) return;
        const saved = session.current;
        if (!saved) {
          reset(ERROR_TEXT.network);
          return;
        }
        // Phone slept or network blinked: resume the same seat.
        const delay = RECONNECT_DELAYS[attempt.current++];
        if (delay === undefined) {
          reset(ERROR_TEXT.network);
          return;
        }
        setReconnecting(true);
        setTimeout(() => {
          if (session.current === saved) connect(saved.code, { type: "resume", playerId: saved.playerId, token: saved.token });
        }, delay);
      };
    },
    [reset],
  );

  // Resume after a reload.
  const resumed = useRef(false);
  useEffect(() => {
    const saved = readSession();
    if (!saved || resumed.current) return;
    resumed.current = true;
    session.current = saved;
    setConnecting(true);
    connect(saved.code, { type: "resume", playerId: saved.playerId, token: saved.token });
  }, [connect]);

  const join = (roomCode: string, nickname: string) => {
    setError(null);
    setConnecting(true);
    connect(roomCode.trim().toUpperCase(), { type: "join", nickname });
  };

  const create = async (nickname: string, options: { solo?: boolean } = {}) => {
    soloPending.current = options.solo ?? false;
    setError(null);
    setConnecting(true);
    try {
      const response = await fetch(`${API_BASE}/api/rooms`, { method: "POST" });
      if (!response.ok) throw new Error(String(response.status));
      const { code: roomCode } = (await response.json()) as CreateRoomResponse;
      connect(roomCode, { type: "join", nickname });
    } catch {
      setConnecting(false);
      setError(ERROR_TEXT.network);
    }
  };

  const send = (message: ClientMessage) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message));
  };

  const leave = () => {
    leaving.current = true;
    send({ type: "leave" });
    socket.current?.close();
    reset(null);
  };

  return { code, view, myId, secret, reactions, error, connecting, reconnecting, create, join, leave, send };
}
