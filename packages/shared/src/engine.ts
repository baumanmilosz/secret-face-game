import { BOARD_SIZE, createRng, generateBoard, shuffle } from "./board.ts";
import { answerQuestion, filterCandidates, getQuestion } from "./questions.ts";
import { BOT_NAMES } from "./bot.ts";
import { MAX_PLAYERS, MIN_PLAYERS, TURN_SECONDS, type LogEntry, type Phase, type Power } from "./protocol.ts";
import { DEFAULT_THEME, getTheme, isThemeId, type Character } from "./themes/index.ts";

const MAX_LOG = 100;

export interface PlayerState {
  id: string;
  nickname: string;
  connected: boolean;
  /** Computer player driven by the server. */
  bot: boolean;
  alive: boolean;
  score: number;
  seat: number;
  /** Character ids still possible for this player's secret. Public knowledge. */
  candidates: number[];
  /** -1 while hidden. */
  revealedSecret: number;
  /** One-time powers still available this game. */
  powers: Power[];
  /** Skips their next turn (hit by Block). */
  blocked: boolean;
}

/** Everything every client may see. Secrets are never part of it. */
export interface PublicState {
  phase: Phase;
  hostId: string;
  seed: number;
  players: PlayerState[];
  turnPlayerId: string;
  /** Epoch ms when the current turn times out. */
  turnEndsAt: number;
  winnerId: string;
  log: LogEntry[];
  /** Character theme of the board, chosen by the host in the lobby. */
  theme: string;
  /** The current player activated Double and acts once more after this action. */
  bonusAction: boolean;
}

export type JoinResult = { ok: true } | { ok: false; reason: "started" | "full" };

export function cleanNickname(raw: unknown): string {
  const nickname = typeof raw === "string" ? raw.trim().slice(0, 16) : "";
  return nickname || "Gracz";
}

/**
 * Authoritative rules of one room, free of any transport.
 * Every mutating method validates its input and returns true when state changed.
 */
export class GameEngine {
  private state: PublicState = {
    phase: "lobby",
    hostId: "",
    seed: 0,
    players: [],
    turnPlayerId: "",
    turnEndsAt: 0,
    winnerId: "",
    log: [],
    theme: DEFAULT_THEME,
    bonusAction: false,
  };
  private secrets = new Map<string, number>();
  private board: Character[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  get phase(): Phase {
    return this.state.phase;
  }

  get turnEndsAt(): number {
    return this.state.turnEndsAt;
  }

  get turnPlayerId(): string {
    return this.state.turnPlayerId;
  }

  publicState(): PublicState {
    return structuredClone(this.state);
  }

  secretOf(playerId: string): number | undefined {
    return this.state.phase === "lobby" ? undefined : this.secrets.get(playerId);
  }

  hasPlayer(playerId: string): boolean {
    return this.state.players.some((p) => p.id === playerId);
  }

  private player(id: string): PlayerState | undefined {
    return this.state.players.find((p) => p.id === id);
  }

  // ---- membership ----

  join(id: string, nickname: unknown): JoinResult {
    if (this.state.phase !== "lobby") return { ok: false, reason: "started" };
    if (this.state.players.length >= MAX_PLAYERS) return { ok: false, reason: "full" };
    this.addPlayer(id, cleanNickname(nickname), false);
    if (!this.state.hostId) this.state.hostId = id;
    return { ok: true };
  }

  /** Host picks the character theme for the next game. */
  setTheme(by: string, theme: unknown): boolean {
    const { state } = this;
    if (by !== state.hostId || state.phase !== "lobby" || !isThemeId(theme) || state.theme === theme) return false;
    state.theme = theme;
    return true;
  }

  /** Host adds a computer player in the lobby. Returns the bot's id, or null. */
  addBot(by: string): string | null {
    const { state } = this;
    if (by !== state.hostId || state.phase !== "lobby" || state.players.length >= MAX_PLAYERS) return null;
    const used = new Set(state.players.map((p) => p.nickname));
    const nickname = BOT_NAMES.find((n) => !used.has(n)) ?? `Bot ${state.players.length + 1}`;
    const id = `bot-${Math.floor(this.random() * 1e9).toString(36)}`;
    this.addPlayer(id, nickname, true);
    return id;
  }

  removeBot(by: string, botId: unknown): boolean {
    const { state } = this;
    const bot = state.players.find((p) => p.id === botId && p.bot);
    if (by !== state.hostId || state.phase !== "lobby" || !bot) return false;
    state.players = state.players.filter((p) => p !== bot);
    return true;
  }

  isBot(id: string): boolean {
    return this.player(id)?.bot ?? false;
  }

  /** True while at least one human is connected. */
  hasConnectedHuman(): boolean {
    return this.state.players.some((p) => !p.bot && p.connected);
  }

  private addPlayer(id: string, nickname: string, bot: boolean) {
    this.state.players.push({
      id,
      nickname,
      connected: true,
      bot,
      alive: true,
      score: 0,
      seat: this.state.players.length,
      candidates: [],
      revealedSecret: -1,
      powers: [],
      blocked: false,
    });
  }

  setConnected(id: string, connected: boolean): boolean {
    const player = this.player(id);
    if (!player || player.connected === connected) return false;
    player.connected = connected;
    return true;
  }

  /** Player is gone for good (left or reconnect window expired). */
  leave(id: string, now: number): boolean {
    const player = this.player(id);
    if (!player) return false;

    if (this.state.phase === "playing" && player.alive) {
      this.eliminate(player);
      this.addLog({ kind: "left", actorId: id });
      if (this.state.turnPlayerId === id) this.nextTurn(now);
      this.checkWin();
    }
    if (this.state.phase === "playing") player.connected = false;
    else this.state.players = this.state.players.filter((p) => p.id !== id);

    if (this.state.hostId === id) {
      this.state.hostId = this.state.players.find((p) => p.connected && !p.bot && p.id !== id)?.id ?? "";
    }
    return true;
  }

  // ---- actions ----

  start(by: string, now: number): boolean {
    const { state } = this;
    if (by !== state.hostId || state.phase !== "lobby") return false;
    const players = state.players.filter((p) => p.connected);
    if (players.length < MIN_PLAYERS) return false;

    state.players = players;
    state.seed = Math.floor(this.random() * 2 ** 31);
    this.board = generateBoard(state.seed, state.theme);
    const rng = createRng(state.seed ^ 0x5eed);
    const secrets = shuffle(rng, this.board.map((c) => c.id));
    const seats = shuffle(rng, players);

    this.secrets.clear();
    seats.forEach((player, seat) => {
      player.seat = seat;
      player.alive = true;
      player.revealedSecret = -1;
      player.candidates = this.board.map((c) => c.id);
      player.powers = ["scan", "double", "block"];
      player.blocked = false;
      this.secrets.set(player.id, secrets[seat]!);
    });
    state.players.sort((a, b) => a.seat - b.seat);
    state.log = [];
    state.winnerId = "";
    state.bonusAction = false;
    state.phase = "playing";
    this.startTurn(seats[0]!.id, now);
    return true;
  }

  ask(by: string, targetId: unknown, questionId: unknown, now: number): boolean {
    const target = this.validateAction(by, targetId);
    const question = getQuestion(this.state.theme, String(questionId));
    if (!target || !question) return false;

    const answer = answerQuestion(question, this.board[this.secrets.get(target.id)!]!);
    target.candidates = filterCandidates(target.candidates, this.board, question, answer);
    this.addLog({ kind: "ask", actorId: by, targetId: target.id, questionId: question.id, answer });
    this.endAction(now);
    return true;
  }

  guess(by: string, targetId: unknown, characterId: unknown, now: number): boolean {
    const target = this.validateAction(by, targetId);
    const id = Number(characterId);
    if (!target || !Number.isInteger(id) || id < 0 || id >= BOARD_SIZE) return false;

    const correct = this.secrets.get(target.id) === id;
    this.addLog({ kind: "guess", actorId: by, targetId: target.id, characterId: id, correct });

    if (correct) {
      this.player(by)!.score += 1;
      this.eliminate(target);
      if (this.checkWin()) return true;
    } else {
      target.candidates = target.candidates.filter((c) => c !== id);
    }
    this.endAction(now);
    return true;
  }

  // ---- powers (each once per game) ----

  /** Reveals the exact value of one trait of the target's secret. Uses the action. */
  scan(by: string, targetId: unknown, trait: unknown, now: number): boolean {
    const target = this.validateAction(by, targetId);
    const known = getTheme(this.state.theme).traits.some((t) => t.key === trait);
    if (!target || !known || !this.consumePower(by, "scan")) return false;
    const key = trait as string;
    const value = this.board[this.secrets.get(target.id)!]!.traits[key]!;
    target.candidates = target.candidates.filter((id) => this.board[id]!.traits[key] === value);
    this.addLog({ kind: "scan", actorId: by, targetId: target.id, trait: key, value });
    this.endAction(now);
    return true;
  }

  /** Grants one extra action this turn. Free: does not use the action. */
  double(by: string, now: number): boolean {
    const { state } = this;
    if (state.phase !== "playing" || state.turnPlayerId !== by || state.bonusAction) return false;
    if (!this.consumePower(by, "double")) return false;
    state.bonusAction = true;
    this.addLog({ kind: "double", actorId: by });
    this.startTurn(by, now);
    return true;
  }

  /** The target skips their next turn. Free: does not use the action. */
  block(by: string, targetId: unknown, now: number): boolean {
    const target = this.validateAction(by, targetId);
    if (!target || target.blocked || !this.consumePower(by, "block")) return false;
    target.blocked = true;
    this.addLog({ kind: "block", actorId: by, targetId: target.id });
    this.startTurn(by, now);
    return true;
  }

  /** Called by the host when the turn deadline passes. */
  timeout(now: number): boolean {
    const { state } = this;
    if (state.phase !== "playing" || now < state.turnEndsAt) return false;
    this.addLog({ kind: "timeout", actorId: state.turnPlayerId });
    state.bonusAction = false;
    this.nextTurn(now);
    return true;
  }

  rematch(by: string): boolean {
    const { state } = this;
    if (by !== state.hostId || state.phase !== "finished") return false;
    state.players = state.players.filter((p) => p.connected);
    for (const player of state.players) {
      player.alive = true;
      player.revealedSecret = -1;
      player.candidates = [];
      player.powers = [];
      player.blocked = false;
    }
    state.bonusAction = false;
    this.secrets.clear();
    state.phase = "lobby";
    state.turnPlayerId = "";
    state.turnEndsAt = 0;
    state.winnerId = "";
    state.log = [];
    return true;
  }

  // ---- flow ----

  private validateAction(by: string, targetId: unknown): PlayerState | undefined {
    const { state } = this;
    if (state.phase !== "playing" || state.turnPlayerId !== by) return;
    if (typeof targetId !== "string" || targetId === by) return;
    const target = this.player(targetId);
    return target?.alive ? target : undefined;
  }

  private consumePower(by: string, power: Power): boolean {
    const player = this.player(by);
    if (!player?.powers.includes(power)) return false;
    player.powers = player.powers.filter((p) => p !== power);
    return true;
  }

  /** After an action: use up a Double bonus, or pass the turn. */
  private endAction(now: number) {
    if (this.state.phase !== "playing") return;
    if (this.state.bonusAction) {
      this.state.bonusAction = false;
      this.startTurn(this.state.turnPlayerId, now);
      return;
    }
    this.nextTurn(now);
  }

  private startTurn(playerId: string, now: number) {
    this.state.turnPlayerId = playerId;
    this.state.turnEndsAt = now + TURN_SECONDS * 1000;
  }

  private nextTurn(now: number) {
    if (this.state.phase !== "playing") return;
    const alive = this.state.players.filter((p) => p.alive).sort((a, b) => a.seat - b.seat);
    if (alive.length === 0) return;
    this.state.bonusAction = false;
    let seat = this.player(this.state.turnPlayerId)?.seat ?? -1;
    // Walk the seats; a blocked player loses this turn and the block wears off.
    for (let step = 0; step <= alive.length; step++) {
      const next = alive.find((p) => p.seat > seat) ?? alive[0]!;
      if (!next.blocked || step === alive.length) {
        next.blocked = false;
        this.startTurn(next.id, now);
        return;
      }
      next.blocked = false;
      this.addLog({ kind: "skipped", actorId: next.id });
      seat = next.seat;
    }
  }

  private eliminate(player: PlayerState) {
    player.alive = false;
    player.revealedSecret = this.secrets.get(player.id) ?? -1;
  }

  private checkWin(): boolean {
    const alive = this.state.players.filter((p) => p.alive);
    if (alive.length > 1) return false;
    const { state } = this;
    state.phase = "finished";
    state.winnerId = alive[0]?.id ?? "";
    state.turnPlayerId = "";
    state.turnEndsAt = 0;
    for (const player of state.players) player.revealedSecret = this.secrets.get(player.id) ?? -1;
    if (state.winnerId) this.addLog({ kind: "win", actorId: state.winnerId });
    return true;
  }

  private addLog(entry: LogEntry) {
    this.state.log.push(entry);
    if (this.state.log.length > MAX_LOG) this.state.log.shift();
  }
}
