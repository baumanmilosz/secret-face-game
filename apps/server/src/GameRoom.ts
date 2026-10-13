import { Room, type Client } from "@colyseus/core";
import {
  BOARD_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  RECONNECT_SECONDS,
  TURN_SECONDS,
  answerQuestion,
  createRng,
  filterCandidates,
  generateBoard,
  getQuestion,
  shuffle,
  type AskMessage,
  type Character,
  type GuessMessage,
  type JoinOptions,
  type LogEntry,
  type SecretMessage,
} from "@secret-face/shared";
import { GameState, Player } from "./state.ts";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O to avoid confusion with 1/0
const activeCodes = new Set<string>();
const MAX_LOG = 100;

function generateCode(): string {
  for (;;) {
    let code = "";
    for (let i = 0; i < 4; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    if (!activeCodes.has(code)) {
      activeCodes.add(code);
      return code;
    }
  }
}

function cleanNickname(raw: unknown): string {
  const nickname = typeof raw === "string" ? raw.trim().slice(0, 16) : "";
  return nickname || "Gracz";
}

export class GameRoom extends Room<{ state: GameState }> {
  maxClients = MAX_PLAYERS;
  maxMessagesPerSecond = 20;
  state = new GameState();

  /** Secrets never enter synced state. sessionId → character id. */
  private secrets = new Map<string, number>();
  private board: Character[] = [];
  private turnTimer: { clear(): void } | undefined;

  messages = {
    start: (client: Client) => this.handleStart(client),
    ask: (client: Client, message: AskMessage) => this.handleAsk(client, message),
    guess: (client: Client, message: GuessMessage) => this.handleGuess(client, message),
    rematch: (client: Client) => this.handleRematch(client),
  };

  onCreate() {
    this.roomId = generateCode();
  }

  onJoin(client: Client, options?: JoinOptions) {
    if (this.state.phase !== "lobby") throw new Error("Game already started");
    const player = new Player();
    player.id = client.sessionId;
    player.nickname = cleanNickname(options?.nickname);
    this.state.players.set(client.sessionId, player);
    if (!this.state.hostId) this.state.hostId = client.sessionId;
  }

  async onDrop(client: Client) {
    const player = this.state.players.get(client.sessionId);
    if (player) player.connected = false;
    await this.allowReconnection(client, RECONNECT_SECONDS);
  }

  onReconnect(client: Client) {
    const player = this.state.players.get(client.sessionId);
    if (player) player.connected = true;
    this.sendSecret(client);
  }

  onLeave(client: Client) {
    const id = client.sessionId;
    const player = this.state.players.get(id);
    if (!player) return;

    if (this.state.phase === "playing" && player.alive) {
      this.eliminate(player);
      this.addLog({ kind: "left", actorId: id });
      if (this.state.turnPlayerId === id) this.nextTurn();
      this.checkWin();
    }
    if (this.state.phase !== "playing") this.state.players.delete(id);
    else player.connected = false;

    if (this.state.hostId === id) {
      const next = [...this.state.players.values()].find((p) => p.connected);
      this.state.hostId = next?.id ?? "";
    }
  }

  onDispose() {
    activeCodes.delete(this.roomId);
    this.turnTimer?.clear();
  }

  // ---- handlers ----

  private handleStart(client: Client) {
    const { state } = this;
    if (client.sessionId !== state.hostId || state.phase !== "lobby") return;
    const players = [...state.players.values()].filter((p) => p.connected);
    if (players.length < MIN_PLAYERS) return;

    state.seed = Math.floor(Math.random() * 2 ** 31);
    this.board = generateBoard(state.seed);
    const rng = createRng(state.seed ^ 0x5eed);
    const secrets = shuffle(rng, this.board.map((c) => c.id));
    const seats = shuffle(rng, players);

    this.secrets.clear();
    seats.forEach((player, seat) => {
      player.seat = seat;
      player.alive = true;
      player.revealedSecret = -1;
      player.candidates.clear();
      player.candidates.push(...this.board.map((c) => c.id));
      this.secrets.set(player.id, secrets[seat]!);
    });
    state.log.clear();
    state.winnerId = "";
    state.phase = "playing";
    this.lock();

    for (const c of this.clients) this.sendSecret(c);
    this.startTurn(seats[0]!.id);
  }

  private handleAsk(client: Client, message: AskMessage) {
    const target = this.validateAction(client, message?.targetId);
    const question = getQuestion(String(message?.questionId));
    if (!target || !question) return;

    const secret = this.board[this.secrets.get(target.id)!]!;
    const answer = answerQuestion(question, secret);
    const remaining = filterCandidates([...target.candidates], this.board, question, answer);
    target.candidates.clear();
    target.candidates.push(...remaining);

    this.addLog({ kind: "ask", actorId: client.sessionId, targetId: target.id, questionId: question.id, answer });
    this.nextTurn();
  }

  private handleGuess(client: Client, message: GuessMessage) {
    const target = this.validateAction(client, message?.targetId);
    const characterId = Number(message?.characterId);
    if (!target || !Number.isInteger(characterId) || characterId < 0 || characterId >= BOARD_SIZE) return;

    const correct = this.secrets.get(target.id) === characterId;
    this.addLog({ kind: "guess", actorId: client.sessionId, targetId: target.id, characterId, correct });

    if (correct) {
      this.state.players.get(client.sessionId)!.score += 1;
      this.eliminate(target);
      if (this.checkWin()) return;
    } else {
      const index = target.candidates.indexOf(characterId);
      if (index >= 0) target.candidates.splice(index, 1);
    }
    this.nextTurn();
  }

  private handleRematch(client: Client) {
    const { state } = this;
    if (client.sessionId !== state.hostId || state.phase !== "finished") return;
    for (const player of [...state.players.values()]) {
      if (!player.connected) {
        state.players.delete(player.id);
        continue;
      }
      player.alive = true;
      player.revealedSecret = -1;
      player.candidates.clear();
    }
    this.secrets.clear();
    state.phase = "lobby";
    state.turnPlayerId = "";
    state.turnEndsAt = 0;
    state.winnerId = "";
    state.log.clear();
    this.unlock();
  }

  // ---- game flow ----

  /** Returns the target if the client may act on it now. */
  private validateAction(client: Client, targetId: unknown): Player | undefined {
    const { state } = this;
    if (state.phase !== "playing" || state.turnPlayerId !== client.sessionId) return;
    if (typeof targetId !== "string" || targetId === client.sessionId) return;
    const target = state.players.get(targetId);
    return target?.alive ? target : undefined;
  }

  private alivePlayers(): Player[] {
    return [...this.state.players.values()].filter((p) => p.alive).sort((a, b) => a.seat - b.seat);
  }

  private startTurn(playerId: string) {
    this.turnTimer?.clear();
    this.state.turnPlayerId = playerId;
    this.state.turnEndsAt = Date.now() + TURN_SECONDS * 1000;
    this.turnTimer = this.clock.setTimeout(() => {
      if (this.state.phase !== "playing" || this.state.turnPlayerId !== playerId) return;
      this.addLog({ kind: "timeout", actorId: playerId });
      this.nextTurn();
    }, TURN_SECONDS * 1000);
  }

  private nextTurn() {
    if (this.state.phase !== "playing") return;
    const alive = this.alivePlayers();
    if (alive.length === 0) return;
    const current = this.state.players.get(this.state.turnPlayerId);
    const currentSeat = current?.seat ?? -1;
    const next = alive.find((p) => p.seat > currentSeat) ?? alive[0]!;
    this.startTurn(next.id);
  }

  private eliminate(player: Player) {
    player.alive = false;
    player.revealedSecret = this.secrets.get(player.id) ?? -1;
  }

  private checkWin(): boolean {
    const alive = this.alivePlayers();
    if (alive.length > 1) return false;
    const { state } = this;
    state.phase = "finished";
    state.winnerId = alive[0]?.id ?? "";
    state.turnPlayerId = "";
    state.turnEndsAt = 0;
    this.turnTimer?.clear();
    for (const player of state.players.values()) player.revealedSecret = this.secrets.get(player.id) ?? -1;
    if (state.winnerId) this.addLog({ kind: "win", actorId: state.winnerId });
    return true;
  }

  private sendSecret(client: Client) {
    const characterId = this.secrets.get(client.sessionId);
    if (characterId === undefined || this.state.phase === "lobby") return;
    client.send("secret", { characterId } satisfies SecretMessage);
  }

  private addLog(entry: LogEntry) {
    this.state.log.push(JSON.stringify(entry));
    if (this.state.log.length > MAX_LOG) this.state.log.shift();
  }
}
