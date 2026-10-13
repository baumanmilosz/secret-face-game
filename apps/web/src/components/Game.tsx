import {
  buildCompound,
  getTheme,
  questionsFor,
  type CompoundOp,
  traitLabels,
  REACTIONS,
  REACTION_COOLDOWN_MS,
  type Reaction,
  generateBoard,
  getQuestion,
  isUseful,
  splitCandidates,
  type Character,
  type LogEntry,
} from "@secret-face/shared";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type { GameView, PlayerView, ReactionBubble } from "../net.ts";
import { useGameFeedback } from "../feedback.ts";
import { isMuted, playSound, setMuted } from "../sound.ts";
import { Avatar } from "./Avatar.tsx";

interface Props {
  view: GameView;
  myId: string;
  secret: number | null;
  reactions: ReactionBubble[];
  onReact: (emoji: Reaction) => void;
  onAsk: (targetId: string, questionId: string) => void;
  onGuess: (targetId: string, characterId: number) => void;
  onScan: (targetId: string, trait: string) => void;
  onDouble: () => void;
  onBlock: (targetId: string) => void;
  onRematch: () => void;
  onLeave: () => void;
}


function useNow(interval = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

function describe(entry: LogEntry, name: (id: string) => string, board: Character[], themeId: string): string {
  switch (entry.kind) {
    case "ask":
      return `${name(entry.actorId)} → ${name(entry.targetId)}: ${getQuestion(themeId, entry.questionId)?.label ?? "?"} ${entry.answer ? "TAK" : "NIE"}`;
    case "guess":
      return `${name(entry.actorId)} zgaduje, że ${name(entry.targetId)} to ${board[entry.characterId]?.name}: ${entry.correct ? "TRAFIONE!" : "pudło"}`;
    case "scan":
    {
      const labels = traitLabels(getTheme(themeId), entry.trait, entry.value);
      return `${name(entry.actorId)} skanuje ${name(entry.targetId)}: ${labels.trait} — ${labels.value}`;
    }
    case "double":
      return `${name(entry.actorId)} używa podwójnego ruchu`;
    case "block":
      return `${name(entry.actorId)} blokuje gracza ${name(entry.targetId)}`;
    case "skipped":
      return `${name(entry.actorId)} traci turę (blokada)`;
    case "timeout":
      return `${name(entry.actorId)} nie zdążył(a) z ruchem`;
    case "left":
      return `${name(entry.actorId)} opuścił(a) grę`;
    case "win":
      return `${name(entry.actorId)} wygrywa!`;
  }
}

export function Game({ view, myId, secret, reactions, onReact, onAsk, onGuess, onScan, onDouble, onBlock, onRematch, onLeave }: Props) {
  const theme = getTheme(view.theme);
  const board = useMemo(() => generateBoard(view.seed, view.theme), [view.seed, view.theme]);
  const questions = questionsFor(view.theme);
  const groups = useMemo(() => [...new Set(questions.map((q) => q.group))], [questions]);
  const byId = useMemo(() => new Map(view.players.map((p) => [p.id, p])), [view.players]);
  const name = (id: string) => (id === myId ? "Ty" : byId.get(id)?.nickname ?? "?");
  const me = byId.get(myId);
  const opponents = view.players.filter((p) => p.id !== myId);

  const [selectedId, setSelectedId] = useState<string>(() => opponents.find((p) => p.alive)?.id ?? myId);
  const [mode, setMode] = useState<"ask" | "guess" | "powers">("ask");
  const [group, setGroup] = useState(groups[0]!);
  const [pendingGuess, setPendingGuess] = useState<number | null>(null);
  /** Compound question builder: two simple questions joined with AND / OR. */
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState<{ first?: string; op: CompoundOp; second?: string }>({ op: "and" });

  const selected = byId.get(selectedId) ?? opponents[0] ?? me!;
  const myTurn = view.phase === "playing" && view.turnPlayerId === myId;
  const canTarget = myTurn && selected.id !== myId && selected.alive;
  const secondsLeft = Math.max(0, Math.ceil((view.turnEndsAt - useNow()) / 1000));

  // Move off a target once they are eliminated.
  useEffect(() => {
    if (!selected.alive && view.phase === "playing") {
      const next = opponents.find((p) => p.alive);
      if (next) setSelectedId(next.id);
    }
  }, [selected.alive, view.phase, opponents]);

  useEffect(() => setPendingGuess(null), [view.turnPlayerId, selectedId, mode]);
  useEffect(() => setDraft({ op: "and" }), [view.turnPlayerId, selectedId]);

  // Signal the start of my turn: focus an opponent, vibrate, mark the tab title.
  useEffect(() => {
    if (!myTurn) {
      document.title = "Tajna Twarz";
      return;
    }
    setMode("ask");
    setSelectedId((current) => {
      const target = byId.get(current);
      return target && target.id !== myId && target.alive ? current : opponents.find((p) => p.alive)?.id ?? current;
    });
    try {
      navigator.vibrate?.(150);
    } catch {
      // Vibration is unsupported on many devices.
    }
    document.title = "● Twój ruch · Tajna Twarz";
    playSound("turn");
    // Runs only when the turn changes, not on every state patch.
  }, [myTurn, view.turnPlayerId]);

  useGameFeedback(view.log, myId);
  const [reactionCooldown, setReactionCooldown] = useState(false);
  const react = (emoji: Reaction) => {
    if (reactionCooldown) return;
    onReact(emoji);
    setReactionCooldown(true);
    setTimeout(() => setReactionCooldown(false), REACTION_COOLDOWN_MS);
  };
  const [muted, setMutedState] = useState(isMuted);
  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  // Toast fades after a few seconds so it never hides the board for long.
  const [toastVisible, setToastVisible] = useState(false);
  useEffect(() => {
    if (view.log.length === 0) return;
    setToastVisible(true);
    const id = setTimeout(() => setToastVisible(false), 4000);
    return () => clearTimeout(id);
  }, [view.log.length]);

  const questionSplits = useMemo(
    () => new Map(questions.map((q) => [q.id, splitCandidates(selected.candidates, board, q)])),
    [selected.candidates, board, questions],
  );

  const lastEntry = view.log.at(-1);
  const candidates = new Set(selected.candidates);
  const revealed = selected.id === myId ? secret ?? -1 : selected.revealedSecret;

  return (
    <main className="game">
      <header className="topbar">
        <div className="secret-card">
          {secret !== null && board[secret] && <Avatar character={board[secret]} theme={view.theme} />}
          <div>
            <small>Twoja tajna twarz</small>
            <strong>{secret !== null ? board[secret]?.name : "…"}</strong>
          </div>
        </div>
        <div className={`turn ${myTurn ? "mine" : ""}`}>
          {view.phase === "finished" ? (
            <strong>Koniec gry</strong>
          ) : (
            <>
              <small>{myTurn ? (view.bonusAction ? "Twój ruch · +1" : "Twój ruch") : `Ruch: ${name(view.turnPlayerId)}`}</small>
              <strong className={secondsLeft <= 10 ? "urgent" : ""}>{secondsLeft}s</strong>
            </>
          )}
        </div>
      </header>

      <nav className="player-tabs" aria-label="Plansze graczy">
        {view.players.map((p) => (
          <PlayerTab
            key={p.id}
            player={p}
            me={p.id === myId}
            active={p.id === selected.id}
            turn={p.id === view.turnPlayerId}
            onClick={() => setSelectedId(p.id)}
            board={board}
            theme={view.theme}
            reactions={reactions.filter((r) => r.playerId === p.id)}
          />
        ))}
      </nav>

      <div className="board-caption">
        <p>
          {selected.id === myId ? "Co inni wiedzą o Tobie" : `Plansza gracza ${selected.nickname}`} · zostało {selected.candidates.length}
        </p>
        <button className="icon-btn" onClick={toggleMute} aria-pressed={!muted} aria-label={muted ? "Włącz dźwięk" : "Wycisz dźwięk"}>
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      <section className="board">
        {board.map((c) => {
          const out = !candidates.has(c.id);
          const isRevealed = revealed === c.id;
          const guessable = canTarget && mode === "guess" && !out;
          return (
            <motion.button
              key={c.id}
              className={`tile ${pendingGuess === c.id ? "picked" : ""} ${isRevealed ? "revealed" : ""} ${guessable ? "guessable" : ""}`}
              animate={{ rotateY: out ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              disabled={!guessable}
              aria-pressed={guessable ? pendingGuess === c.id : undefined}
              onClick={() => setPendingGuess(c.id)}
              aria-label={`${c.name}${out ? ", odrzucony" : ""}`}
            >
              <span className="face front">
                <Avatar character={c} theme={view.theme} />
                <span className="name">{c.name}</span>
              </span>
              <span className="face back" />
            </motion.button>
          );
        })}
      </section>

      {view.phase === "playing" && (
        <section className="actions">
          {!me?.alive ? (
            <p className="hint">Odpadłeś(-aś). Oglądasz grę do końca.</p>
          ) : !myTurn ? (
            <p className="hint">
              {byId.get(view.turnPlayerId)?.bot
                ? `${name(view.turnPlayerId)} myśli…`
                : "Czekaj na swój ruch. Możesz przeglądać plansze innych graczy."}
            </p>
          ) : selected.id === myId || !selected.alive ? (
            <p className="hint">Wybierz przeciwnika u góry.</p>
          ) : (
            <>
              <div className="mode-switch" role="tablist">
                <button role="tab" aria-selected={mode === "ask"} className={mode === "ask" ? "on" : ""} onClick={() => setMode("ask")}>
                  Zapytaj
                </button>
                <button role="tab" aria-selected={mode === "guess"} className={mode === "guess" ? "on" : ""} onClick={() => setMode("guess")}>
                  Zgadnij
                </button>
                <button role="tab" aria-selected={mode === "powers"} className={mode === "powers" ? "on" : ""} onClick={() => setMode("powers")}>
                  Moce <span className="count">{me?.powers.length ?? 0}</span>
                </button>
              </div>

              {mode === "ask" ? (
                <>
                  <div className="compose-switch" role="tablist" aria-label="Rodzaj pytania">
                    <button role="tab" aria-selected={!composing} className={composing ? "" : "on"} onClick={() => setComposing(false)}>
                      Proste
                    </button>
                    <button role="tab" aria-selected={composing} className={composing ? "on" : ""} onClick={() => setComposing(true)}>
                      Złożone (i / albo)
                    </button>
                  </div>
                  {composing && <CompoundBuilder themeId={view.theme} draft={draft} setDraft={setDraft} candidates={selected.candidates} board={board} onAsk={(id) => onAsk(selected.id, id)} />}
                  <div className="chips">
                    {groups.map((g) => {
                      const useful = questions.some((q) => q.group === g && isUseful(questionSplits.get(q.id)!));
                      return (
                        <button key={g} className={`chip ${g === group ? "on" : ""} ${useful ? "" : "spent"}`} onClick={() => setGroup(g)}>
                          {g}
                        </button>
                      );
                    })}
                  </div>
                  <div className="questions">
                    {questions.filter((q) => q.group === group).map((q) => {
                      const split = questionSplits.get(q.id)!;
                      const useful = isUseful(split);
                      return (
                        <button
                          key={q.id}
                          className={`question ${composing && (draft.first === q.id || draft.second === q.id) ? "picked" : ""}`}
                          disabled={composing ? !canPick(draft, q.id, view.theme) : !useful}
                          onClick={() => (composing ? setDraft(pick(draft, q.id)) : onAsk(selected.id, q.id))}
                          title={useful || composing ? undefined : "Odpowiedź jest już znana"}
                        >
                          <span>{q.label}</span>
                          <span className="split" aria-label={`tak ${split.yes}, nie ${split.no}`}>
                            {useful ? `${split.yes} / ${split.no}` : "znane"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="split-legend">
                    {composing ? "Wybierz dwa pytania z listy, potem zapytaj o oba naraz." : "Liczby: ile twarzy zostanie przy odpowiedzi TAK / NIE."}
                  </p>
                </>
              ) : mode === "guess" ? (
                <div className="guess-bar">
                  {pendingGuess === null ? (
                    <p className="hint">Dotknij twarzy na planszy gracza {selected.nickname}.</p>
                  ) : (
                    <button className="btn primary" onClick={() => onGuess(selected.id, pendingGuess)}>
                      To jest {board[pendingGuess]?.name}!
                    </button>
                  )}
                  <small>Pudło = tracisz ruch.</small>
                </div>
              ) : (
                <div className="powers">
                  <div className={`power ${me?.powers.includes("scan") ? "" : "used"}`}>
                    <h3>🔍 Skan</h3>
                    <p>Poznaj dokładną wartość jednej cechy gracza {selected.nickname}. Zużywa ruch.</p>
                    {me?.powers.includes("scan") && (
                      <div className="chips wrap">
                        {theme.traits.map((trait) => {
                          const known = new Set(selected.candidates.map((id) => board[id]!.traits[trait.key])).size <= 1;
                          return (
                            <button key={trait.key} className="chip" disabled={known} onClick={() => onScan(selected.id, trait.key)}>
                              {trait.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className={`power ${me?.powers.includes("double") ? "" : "used"}`}>
                    <h3>⏩ Podwójny ruch</h3>
                    <p>Po tej akcji zagrasz jeszcze raz. Nie zużywa ruchu.</p>
                    <button className="btn ghost" disabled={!me?.powers.includes("double") || view.bonusAction} onClick={onDouble}>
                      {view.bonusAction ? "Aktywny" : "Aktywuj"}
                    </button>
                  </div>
                  <div className={`power ${me?.powers.includes("block") ? "" : "used"}`}>
                    <h3>⛔ Blokada</h3>
                    <p>{selected.nickname} straci swoją następną turę. Nie zużywa ruchu.</p>
                    <button className="btn ghost" disabled={!me?.powers.includes("block") || selected.blocked} onClick={() => onBlock(selected.id)}>
                      {selected.blocked ? "Zablokowany" : `Zablokuj: ${selected.nickname}`}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      <AnimatePresence mode="popLayout">
        {lastEntry && toastVisible && (
          <motion.div
            key={view.log.length}
            aria-hidden="true"
            className={`toast ${lastEntry.kind === "ask" ? (lastEntry.answer ? "yes" : "no") : lastEntry.kind === "guess" && lastEntry.correct ? "yes" : ""}`}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {describe(lastEntry, name, board, view.theme)}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="reaction-bar" role="group" aria-label="Reakcje">
        {REACTIONS.map((emoji) => (
          <button key={emoji} onClick={() => react(emoji)} disabled={reactionCooldown} aria-label={`Wyślij reakcję ${emoji}`}>
            {emoji}
          </button>
        ))}
      </div>

      {/* Screen readers hear every event; the visual toast is decorative. */}
      <p className="sr-only" aria-live="polite">
        {lastEntry ? describe(lastEntry, name, board, view.theme) : ""}
      </p>

      <details className="log">
        <summary>Historia ({view.log.length})</summary>
        <ol>
          {[...view.log].reverse().map((entry, i) => (
            <li key={view.log.length - i}>{describe(entry, name, board, view.theme)}</li>
          ))}
        </ol>
      </details>

      {view.phase === "finished" && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <motion.div className="result" initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}>
            <p className="eyebrow">Koniec gry</p>
            <h2>{view.winnerId === myId ? "Wygrywasz!" : `Wygrywa ${name(view.winnerId)}`}</h2>
            <ul className="reveals">
              {view.players.map((p) =>
                board[p.revealedSecret] ? (
                  <li key={p.id}>
                    <Avatar character={board[p.revealedSecret]!} theme={view.theme} />
                    <span>
                      {p.id === myId ? "Ty" : p.nickname}
                      <small>{board[p.revealedSecret]!.name} · {p.score} pkt</small>
                    </span>
                  </li>
                ) : null,
              )}
            </ul>
            {view.hostId === myId ? (
              <button className="btn primary" onClick={onRematch}>
                Rewanż
              </button>
            ) : (
              <p className="hint">Host może rozpocząć rewanż.</p>
            )}
            <button className="btn link" onClick={onLeave}>
              Wyjdź
            </button>
          </motion.div>
        </motion.div>
      )}
    </main>
  );
}

interface PlayerTabProps {
  player: PlayerView;
  me: boolean;
  active: boolean;
  turn: boolean;
  onClick: () => void;
  board: Character[];
  theme: string;
  reactions: ReactionBubble[];
}

function PlayerTab({ player, me, active, turn, onClick, board, theme, reactions }: PlayerTabProps) {
  const revealed = board[player.revealedSecret];
  return (
    <button
      className={`player-tab ${active ? "active" : ""} ${turn ? "is-turn" : ""} ${player.alive ? "" : "out"} ${player.connected ? "" : "offline"}`}
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${me ? "Ty" : player.nickname}: ${player.alive ? `${player.candidates.length} twarzy` : "odpada"}${turn ? ", teraz ruch" : ""}${player.blocked ? ", zablokowany" : ""}${player.connected ? "" : ", rozłączony"}`}
    >
      <span className="mini">{revealed ? <Avatar character={revealed} theme={theme} /> : <span className="q">?</span>}</span>
      <AnimatePresence>
        {reactions.map((r) => (
          <motion.span
            key={r.key}
            className="reaction-bubble"
            aria-hidden="true"
            initial={{ opacity: 0, y: 6, scale: 0.6 }}
            animate={{ opacity: 1, y: -14, scale: 1.15 }}
            exit={{ opacity: 0, y: -26 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
          >
            {r.emoji}
          </motion.span>
        ))}
      </AnimatePresence>
      <span className="who">
        {me ? "Ty" : player.bot ? `🤖 ${player.nickname}` : player.nickname}
        <small>
          {player.alive ? `${player.candidates.length} twarzy` : "odpada"}
          {player.blocked && " · ⛔"}
        </small>
      </span>
    </button>
  );
}

type Draft = { first?: string; op: CompoundOp; second?: string };

/** Fills the first empty slot; tapping a picked question removes it. */
function pick(draft: Draft, id: string): Draft {
  if (draft.first === id) return { ...draft, first: draft.second, second: undefined };
  if (draft.second === id) return { ...draft, second: undefined };
  if (!draft.first) return { ...draft, first: id };
  return { ...draft, second: id };
}

function canPick(draft: Draft, id: string, themeId: string): boolean {
  if (draft.first === id || draft.second === id || !draft.first) return true;
  return buildCompound(themeId, draft.first, draft.op, id) !== undefined;
}

function CompoundBuilder({
  themeId,
  draft,
  setDraft,
  candidates,
  board,
  onAsk,
}: {
  themeId: string;
  draft: Draft;
  setDraft: (draft: Draft) => void;
  candidates: number[];
  board: Character[];
  onAsk: (questionId: string) => void;
}) {
  const label = (id?: string) => (id ? getQuestion(themeId, id)?.label.replace(/^Czy /, "").replace(/\?$/, "") : undefined);
  const compound = draft.first && draft.second ? buildCompound(themeId, draft.first, draft.op, draft.second) : undefined;
  const split = compound ? splitCandidates(candidates, board, compound) : undefined;
  const useful = split ? isUseful(split) : false;

  const setOp = (op: CompoundOp) => {
    // Switching to AND can make the pair invalid (same trait); drop the second pick then.
    const second = draft.first && draft.second && buildCompound(themeId, draft.first, op, draft.second) ? draft.second : undefined;
    setDraft({ ...draft, op, second });
  };

  return (
    <div className="builder">
      <div className="builder-slots">
        <span className={`slot ${draft.first ? "filled" : ""}`}>{label(draft.first) ?? "1. pytanie"}</span>
        <div className="op-switch" role="radiogroup" aria-label="Łącznik">
          {(["and", "or"] as const).map((op) => (
            <button key={op} role="radio" aria-checked={draft.op === op} className={draft.op === op ? "on" : ""} onClick={() => setOp(op)}>
              {op === "and" ? "I" : "ALBO"}
            </button>
          ))}
        </div>
        <span className={`slot ${draft.second ? "filled" : ""}`}>{label(draft.second) ?? "2. pytanie"}</span>
      </div>
      {compound && (
        <button className="btn primary ask-compound" disabled={!useful} onClick={() => onAsk(compound.id)}>
          <span>{compound.label}</span>
          <small>{useful ? `TAK ${split!.yes} / NIE ${split!.no}` : "Odpowiedź jest już znana"}</small>
        </button>
      )}
    </div>
  );
}
