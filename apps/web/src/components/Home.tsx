import { useState } from "react";
import { useInstallPrompt } from "../pwa.ts";

interface Props {
  connecting: boolean;
  error: string | null;
  onCreate: (nickname: string) => void;
  onSolo: (nickname: string) => void;
  onJoin: (code: string, nickname: string) => void;
}

export function Home({ connecting, error, onCreate, onSolo, onJoin }: Props) {
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem("secret-face:nickname") ?? "";
    } catch {
      return "";
    }
  });
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get("room")?.toUpperCase() ?? "");

  const remember = () => {
    try {
      localStorage.setItem("secret-face:nickname", nickname.trim());
    } catch {
      // ignore
    }
  };
  const canAct = nickname.trim().length > 0 && !connecting;
  const install = useInstallPrompt();

  return (
    <main className="home">
      <h1 className="logo">
        Tajna<br />
        <span>Twarz</span>
      </h1>
      <p className="tagline">Pytaj, wykluczaj, zgaduj. Ostatnia nieodkryta twarz wygrywa.</p>

      <label className="field">
        <span>Twój nick</span>
        <input value={nickname} maxLength={16} onChange={(e) => setNickname(e.target.value)} placeholder="np. Miłosz" autoFocus />
      </label>

      <button
        className="btn primary"
        disabled={!canAct}
        onClick={() => {
          remember();
          onCreate(nickname.trim());
        }}
      >
        Stwórz pokój
      </button>

      <button
        className="btn"
        disabled={!canAct}
        onClick={() => {
          remember();
          onSolo(nickname.trim());
        }}
      >
        🤖 Zagraj z botem
      </button>

      <div className="divider">albo dołącz</div>

      <form
        className="join-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canAct || code.length !== 4) return;
          remember();
          onJoin(code, nickname.trim());
        }}
      >
        <input
          className="code-input"
          value={code}
          maxLength={4}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
          placeholder="KOD"
          aria-label="Kod pokoju"
        />
        <button className="btn" disabled={!canAct || code.length !== 4}>
          Dołącz
        </button>
      </form>

      {install && (
        <button className="btn link" onClick={install}>
          📲 Zainstaluj na telefonie
        </button>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
