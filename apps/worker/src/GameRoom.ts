import { DurableObject } from "cloudflare:workers";
import {
  GameEngine,
  IDLE_MINUTES,
  chooseBotMove,
  generateBoard,
  type Character,
  REACTION_COOLDOWN_MS,
  RECONNECT_SECONDS,
  isReaction,
  type ClientMessage,
  type JoinError,
  type PublicState,
  type ServerMessage,
} from "@secret-face/shared";

const MAX_MESSAGES_PER_SECOND = 20;
/** Bots "think" for a moment so their moves are readable. */
const BOT_DELAY_MS = [1200, 2200] as const;

const stopTimer = (timer?: ReturnType<typeof setTimeout>) => {
  if (timer !== undefined) clearTimeout(timer);
};
/** A freshly created code stays reserved this long even before anyone joins. */
const RESERVATION_MS = 5 * 60_000;

interface Session {
  token: string;
  lastReactionAt?: number;
  socket?: WebSocket;
  dropTimer?: ReturnType<typeof setTimeout>;
}

interface SocketInfo {
  playerId?: string;
  windowStart: number;
  messages: number;
}

/**
 * One game room. Cloudflare routes every player with the same room code to this single
 * instance, so the in-memory engine is the authoritative state of the game.
 */
export class GameRoom extends DurableObject<Env> {
  private engine = new GameEngine();
  private createdAt = 0;
  private sessions = new Map<string, Session>();
  private sockets = new Map<WebSocket, SocketInfo>();
  private turnTimer?: ReturnType<typeof setTimeout>;
  private botTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private board: { key: string; characters: Character[] } = { key: "", characters: [] };

  /** Reserves this room for a new code. False if the code is already in use. */
  async init(): Promise<boolean> {
    const reserved = this.createdAt > 0 && Date.now() - this.createdAt < RESERVATION_MS;
    if (reserved || this.sessions.size > 0) return false;
    this.engine = new GameEngine();
    this.createdAt = Date.now();
    this.touch();
    return true;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    server.accept();

    if (this.createdAt === 0) {
      // Browsers cannot read HTTP errors on a WebSocket, so report over the socket.
      this.sendTo(server, { type: "error", error: "not_found" });
      server.close(4004, "not_found");
    } else {
      this.sockets.set(server, { windowStart: Date.now(), messages: 0 });
      server.addEventListener("message", (event) => this.onMessage(server, event.data));
      server.addEventListener("close", () => this.onClose(server));
      server.addEventListener("error", () => this.onClose(server));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---- socket events ----

  private onMessage(ws: WebSocket, data: string | ArrayBuffer) {
    const info = this.sockets.get(ws);
    if (!info || !this.allowMessage(info) || typeof data !== "string") return;

    let message: ClientMessage;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    const now = Date.now();
    const playerId = info.playerId;

    if (message.type === "join") return this.handleJoin(ws, info, message.nickname);
    if (message.type === "resume") return this.handleResume(ws, info, message.playerId, message.token);
    if (!playerId) return;

    let changed = false;
    switch (message.type) {
      case "start":
        changed = this.engine.start(playerId, now);
        if (changed) this.sendSecrets();
        break;
      case "ask":
        changed = this.engine.ask(playerId, message.targetId, message.questionId, now);
        break;
      case "guess":
        changed = this.engine.guess(playerId, message.targetId, message.characterId, now);
        break;
      case "rematch":
        changed = this.engine.rematch(playerId);
        break;
      case "setTheme":
        changed = this.engine.setTheme(playerId, message.theme);
        break;
      case "addBot":
        changed = this.engine.addBot(playerId) !== null;
        break;
      case "removeBot":
        changed = this.engine.removeBot(playerId, message.playerId);
        break;
      case "scan":
        changed = this.engine.scan(playerId, message.targetId, message.trait, now);
        break;
      case "double":
        changed = this.engine.double(playerId, now);
        break;
      case "block":
        changed = this.engine.block(playerId, message.targetId, now);
        break;
      case "react":
        this.handleReaction(playerId, message.emoji, now);
        return;
      case "leave":
        this.removePlayer(playerId);
        ws.close(1000, "left");
        return;
    }
    if (changed) {
      this.touch();
      this.broadcast();
    }
  }

  private onClose(ws: WebSocket) {
    const info = this.sockets.get(ws);
    this.sockets.delete(ws);
    const playerId = info?.playerId;
    const session = playerId ? this.sessions.get(playerId) : undefined;
    if (!playerId || !session || session.socket !== ws) return;

    session.socket = undefined;
    this.engine.setConnected(playerId, false);
    session.dropTimer = setTimeout(() => this.removePlayer(playerId), RECONNECT_SECONDS * 1000);
    this.broadcast();
  }

  // ---- handlers ----

  private handleJoin(ws: WebSocket, info: SocketInfo, nickname: unknown) {
    if (info.playerId) return;
    const playerId = crypto.randomUUID();
    const result = this.engine.join(playerId, nickname);
    if (!result.ok) return this.reject(ws, result.reason);

    const token = crypto.randomUUID();
    this.sessions.set(playerId, { token, socket: ws });
    info.playerId = playerId;
    this.sendTo(ws, { type: "welcome", playerId, token });
    this.touch();
    this.broadcast();
  }

  private handleResume(ws: WebSocket, info: SocketInfo, playerId: unknown, token: unknown) {
    const session = typeof playerId === "string" ? this.sessions.get(playerId) : undefined;
    if (info.playerId || !session || session.token !== token || !this.engine.hasPlayer(playerId as string)) {
      return this.reject(ws, "invalid_session");
    }
    const id = playerId as string;
    stopTimer(session.dropTimer);
    session.dropTimer = undefined;
    if (session.socket && session.socket !== ws) {
      this.sockets.delete(session.socket);
      session.socket.close(4000, "replaced");
    }
    session.socket = ws;
    info.playerId = id;
    this.engine.setConnected(id, true);
    this.sendTo(ws, { type: "welcome", playerId: id, token: session.token });
    const secret = this.engine.secretOf(id);
    if (secret !== undefined) this.sendTo(ws, { type: "secret", characterId: secret });
    this.broadcast();
  }

  /** Reactions are ephemeral: relayed to everyone, never stored in game state. */
  private handleReaction(playerId: string, emoji: unknown, now: number) {
    const session = this.sessions.get(playerId);
    if (!session || !isReaction(emoji) || this.engine.phase === "lobby") return;
    if (session.lastReactionAt !== undefined && now - session.lastReactionAt < REACTION_COOLDOWN_MS) return;
    session.lastReactionAt = now;
    const message = JSON.stringify({ type: "reaction", playerId, emoji } satisfies ServerMessage<PublicState>);
    for (const other of this.sessions.values()) {
      try {
        other.socket?.send(message);
      } catch {
        // closing socket
      }
    }
  }

  private removePlayer(playerId: string) {
    const session = this.sessions.get(playerId);
    stopTimer(session?.dropTimer);
    this.sessions.delete(playerId);
    if (this.engine.leave(playerId, Date.now())) this.broadcast();
  }

  private reject(ws: WebSocket, error: JoinError) {
    this.sendTo(ws, { type: "error", error });
    this.sockets.delete(ws);
    ws.close(4001, error);
  }

  // ---- output ----

  private broadcast() {
    const message = JSON.stringify({ type: "state", state: this.engine.publicState() } satisfies ServerMessage<PublicState>);
    for (const session of this.sessions.values()) {
      try {
        session.socket?.send(message);
      } catch {
        // Socket is closing; its close handler cleans up.
      }
    }
    this.scheduleTurnTimeout();
    this.scheduleBotMove();
  }

  private sendSecrets() {
    for (const [playerId, session] of this.sessions) {
      const characterId = this.engine.secretOf(playerId);
      if (session.socket && characterId !== undefined) this.sendTo(session.socket, { type: "secret", characterId });
    }
  }

  private sendTo(ws: WebSocket, message: ServerMessage<PublicState>) {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // ignore: closing socket
    }
  }

  // ---- timers ----

  private scheduleTurnTimeout() {
    stopTimer(this.turnTimer);
    if (this.engine.phase !== "playing") return;
    const delay = Math.max(0, this.engine.turnEndsAt - Date.now()) + 50;
    this.turnTimer = setTimeout(() => {
      if (this.engine.timeout(Date.now())) this.broadcast();
      else this.scheduleTurnTimeout();
    }, delay);
  }

  /** Plays the bot's turn after a short delay, only while a human is around to watch. */
  private scheduleBotMove() {
    stopTimer(this.botTimer);
    const botId = this.engine.turnPlayerId;
    if (this.engine.phase !== "playing" || !this.engine.isBot(botId) || !this.engine.hasConnectedHuman()) return;

    const [min, max] = BOT_DELAY_MS;
    this.botTimer = setTimeout(() => {
      if (this.engine.turnPlayerId !== botId || this.engine.phase !== "playing") return;
      const state = this.engine.publicState();
      const key = `${state.theme}:${state.seed}`;
      if (this.board.key !== key) this.board = { key, characters: generateBoard(state.seed, state.theme) };
      const move = chooseBotMove(state, this.board.characters, botId, Math.random);
      if (!move) return;
      const now = Date.now();
      const changed =
        move.type === "ask"
          ? this.engine.ask(botId, move.targetId, move.questionId, now)
          : this.engine.guess(botId, move.targetId, move.characterId, now);
      // Bot moves do not count as activity, so a room left alone with bots still goes idle.
      if (changed) this.broadcast();
    }, min + Math.random() * (max - min));
  }

  /** Closes idle rooms so forgotten tabs do not keep the object running. */
  private touch() {
    stopTimer(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      for (const ws of this.sockets.keys()) ws.close(4008, "idle");
      this.sockets.clear();
      for (const session of this.sessions.values()) stopTimer(session.dropTimer);
      this.sessions.clear();
      stopTimer(this.turnTimer);
      stopTimer(this.botTimer);
      this.engine = new GameEngine();
      this.createdAt = 0;
    }, IDLE_MINUTES * 60_000);
  }

  private allowMessage(info: SocketInfo): boolean {
    const now = Date.now();
    if (now - info.windowStart >= 1000) {
      info.windowStart = now;
      info.messages = 0;
    }
    return ++info.messages <= MAX_MESSAGES_PER_SECOND;
  }
}
