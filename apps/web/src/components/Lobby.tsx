import { MIN_PLAYERS, MAX_PLAYERS, THEMES, generateBoard } from "@secret-face/shared";
import { useMemo, useState } from "react";
import { Avatar } from "./Avatar.tsx";
import type { GameView } from "../net.ts";

interface Props {
  code: string;
  view: GameView;
  myId: string;
  onStart: () => void;
  onAddBot: () => void;
  onSetTheme: (theme: string) => void;
  onRemoveBot: (playerId: string) => void;
  onLeave: () => void;
}

export function Lobby({ code, view, myId, onStart, onAddBot, onSetTheme, onRemoveBot, onLeave }: Props) {
  const [copied, setCopied] = useState(false);
  const isHost = view.hostId === myId;
  const enough = view.players.filter((p) => p.connected).length >= MIN_PLAYERS;
  const link = `${location.origin}${location.pathname}?room=${code}`;

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Tajna Twarz", text: `Dołącz do gry, kod: ${code}`, url: link });
      else {
        await navigator.clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }
    } catch {
      // user cancelled share sheet
    }
  };

  return (
    <main className="lobby">
      <p className="eyebrow">Kod pokoju</p>
      <div className="room-code">{code}</div>
      <button className="btn ghost" onClick={share}>
        {copied ? "Skopiowano link" : "Udostępnij link"}
      </button>

      <section className="panel">
        <h2>
          Gracze <small>{view.players.length}/{MAX_PLAYERS}</small>
        </h2>
        <ul className="player-list">
          {view.players.map((p) => (
            <li key={p.id} className={p.connected ? "" : "offline"}>
              <span className="dot" />
              {p.bot && <span aria-hidden="true">🤖</span>}
              {p.nickname}
              {p.bot && <span className="sr-only"> (bot)</span>}
              {p.id === myId && <em> (ty)</em>}
              {p.id === view.hostId && <span className="badge">host</span>}
              {p.score > 0 && <span className="score">{p.score} pkt</span>}
              {p.bot && isHost && (
                <button className="remove" onClick={() => onRemoveBot(p.id)} aria-label={`Usuń bota ${p.nickname}`}>
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <ThemePicker selected={view.theme} editable={isHost} onSelect={onSetTheme} />

      {isHost && view.players.length < MAX_PLAYERS && (
        <button className="btn ghost" onClick={onAddBot}>
          🤖 Dodaj bota
        </button>
      )}
      {isHost ? (
        <button className="btn primary" disabled={!enough} onClick={onStart}>
          {enough ? "Zaczynamy" : `Czekam na graczy (min. ${MIN_PLAYERS})`}
        </button>
      ) : (
        <p className="hint">Host rozpocznie grę, gdy wszyscy dołączą.</p>
      )}
      <button className="btn link" onClick={onLeave}>
        Wyjdź
      </button>
    </main>
  );
}

function ThemePicker({ selected, editable, onSelect }: { selected: string; editable: boolean; onSelect: (theme: string) => void }) {
  // One sample face per theme, from a fixed seed, so the cards are stable.
  const samples = useMemo(() => new Map(THEMES.map((t) => [t.id, generateBoard(7, t.id)[0]!])), []);
  const themes = editable ? THEMES : THEMES.filter((t) => t.id === selected);

  return (
    <section className="panel">
      <h2>Motyw planszy</h2>
      <div className={`theme-grid ${editable ? "" : "single"}`} role={editable ? "radiogroup" : undefined} aria-label="Motyw planszy">
        {themes.map((theme) => (
          <button
            key={theme.id}
            className={`theme-card ${theme.id === selected ? "on" : ""}`}
            role={editable ? "radio" : undefined}
            aria-checked={editable ? theme.id === selected : undefined}
            disabled={!editable}
            onClick={() => onSelect(theme.id)}
          >
            <span className="theme-face">
              <Avatar character={samples.get(theme.id)!} theme={theme.id} />
            </span>
            <span className="theme-name">
              {theme.emoji} {theme.name}
            </span>
            {!editable && <small>{theme.description}</small>}
          </button>
        ))}
      </div>
      {!editable && <p className="hint">Motyw wybiera host.</p>}
    </section>
  );
}
