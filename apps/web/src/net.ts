import { Client, type Room } from "@colyseus/sdk";
import { ROOM_NAME, type JoinOptions, type LogEntry, type Phase, type SecretMessage } from "@secret-face/shared";
import { useCallback, useEffect, useRef, useState } from "react";

// Same origin by default (Vite proxies /api to the game server), so http/https and ws/wss follow the page.
const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? `${location.origin}/api`;
const TOKEN_KEY = "secret-face:reconnect";

export interface PlayerView {
  id: string;
  nickname: string;
  connected: boolean;
  alive: boolean;
  score: number;
  seat: number;
  candidates: number[];
  revealedSecret: number;
}

export interface GameView {
  phase: Phase;
  hostId: string;
  seed: number;
  players: PlayerView[];
  turnPlayerId: string;
  turnEndsAt: number;
  winnerId: string;
  log: LogEntry[];
}

function toView(raw: any): GameView {
  const players = Object.values(raw.players ?? {}) as PlayerView[];
  return {
    phase: raw.phase,
    hostId: raw.hostId,
    seed: raw.seed,
    players: players.sort((a, b) => a.seat - b.seat),
    turnPlayerId: raw.turnPlayerId,
    turnEndsAt: raw.turnEndsAt,
    winnerId: raw.winnerId,
    log: (raw.log ?? []).map((entry: string) => JSON.parse(entry) as LogEntry),
  };
}

function storeToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be unavailable (private mode); reconnect just won't survive a reload.
  }
}

function readToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function useGame() {
  const client = useRef(new Client(SERVER_URL));
  const [room, setRoom] = useState<Room | null>(null);
  const [view, setView] = useState<GameView | null>(null);
  const [secret, setSecret] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const attach = useCallback((joined: Room) => {
    storeToken(joined.reconnectionToken);
    joined.onStateChange((state) => setView(toView((state as any).toJSON())));
    joined.onMessage("secret", (message: SecretMessage) => setSecret(message.characterId));
    joined.onLeave(() => {
      storeToken(null);
      setRoom(null);
      setView(null);
      setSecret(null);
    });
    setRoom(joined);
  }, []);

  // Resume after a reload or a phone sleeping mid-game.
  const resumed = useRef(false);
  useEffect(() => {
    const token = readToken();
    if (!token || resumed.current) return;
    resumed.current = true;
    setConnecting(true);
    client.current
      .reconnect(token)
      .then(attach)
      .catch(() => storeToken(null))
      .finally(() => setConnecting(false));
  }, [attach]);

  const run = useCallback(
    async (action: () => Promise<Room>) => {
      setError(null);
      setConnecting(true);
      try {
        attach(await action());
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        setError(/not found|locked|full|started/i.test(message) ? "Nie można dołączyć do tego pokoju." : "Brak połączenia z serwerem.");
      } finally {
        setConnecting(false);
      }
    },
    [attach],
  );

  const create = (options: JoinOptions) => run(() => client.current.create(ROOM_NAME, options));
  const join = (code: string, options: JoinOptions) =>
    run(() => client.current.joinById(code.trim().toUpperCase(), options));
  const leave = () => room?.leave();
  const send = (type: string, payload?: unknown) => room?.send(type as never, payload as never);

  return { room, view, secret, error, connecting, create, join, leave, send, myId: room?.sessionId ?? "" };
}
