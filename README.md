# Tajna Twarz (Secret Face)

[![CI](https://github.com/baumanmilosz/secret-face-game/actions/workflows/ci.yml/badge.svg)](https://github.com/baumanmilosz/secret-face-game/actions/workflows/ci.yml)

Real-time multiplayer deduction game for the browser, built for phones. 2–6 players each get a secret face from a shared board of 24 procedurally generated characters. Ask other players about traits, watch their boards narrow down, and guess their secret before they guess yours. Last undiscovered face wins.

<p>
  <img src="docs/screenshots/home.png" width="200" alt="Home screen" />
  <img src="docs/screenshots/lobby.png" width="200" alt="Lobby with room code" />
  <img src="docs/screenshots/game.png" width="200" alt="Asking a question with answer split hints" />
  <img src="docs/screenshots/guess.png" width="200" alt="Guess mode" />
</p>

## Features

- **Rooms with a 4-letter code** and a share link, no accounts needed.
- **Server-authoritative rules:** turns, 60 s timer, questions answered by the server, guesses, elimination, rematch.
- **Secrets never leave the server** until a player is eliminated or the game ends; the owner gets theirs through a private message.
- **Public deduction:** every player's remaining candidates are visible to all, with animated card flips.
- **Question hints:** each question shows how many faces would remain for YES / NO; questions with a known answer are disabled.
- **Procedural SVG avatars** generated from traits, on a seeded, balanced board (every question splits the board).
- **Reconnect** after a reload or a phone going to sleep (30 s grace period).
- **Mobile-first UI:** your-turn vibration and tab title, share sheet, safe-area aware layout.

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (phone / desktop)"]
    UI["React 19 + Motion<br/>apps/web"]
  end
  subgraph Server["Node.js 22"]
    Room["Colyseus GameRoom<br/>apps/server"]
    Secrets[("secrets map<br/>server memory only")]
  end
  Shared["packages/shared<br/>traits · board generator · questions · protocol"]

  UI -- "intents: start / ask / guess / rematch" --> Room
  Room -- "state patches (binary delta)" --> UI
  Room -- "private: your secret" --> UI
  Room --- Secrets
  Shared -. used by .-> UI
  Shared -. used by .-> Room
```

```
apps/server      Colyseus GameRoom: rules, turn timer, reconnect, secrets kept server-side
apps/web         React client: home, lobby, game; Vite proxies /api to the server
packages/shared  Pure TypeScript game core shared by server and client
docs/PLAN.md     Rules, architecture and roadmap
```

## Design decisions

- **Authoritative server, intent-only clients.** Clients never send outcomes, only what they want to do. The server validates phase, turn and target, so a modified client cannot cheat.
- **Secrets outside synced state.** Colyseus syncs the whole state to every client, so secrets live in a separate server-side map and are sent only to their owner. A test asserts nobody receives anyone else's secret.
- **Board from a seed.** The server syncs a single number; every client regenerates the identical board locally. Small payload, deterministic tests.
- **Shared game core.** Question logic and board generation are framework-free TypeScript used by both sides, ready for a bot and a mobile client.
- **Single origin.** The client reaches the server via `/api` on its own origin, so LAN play, tunnels and HTTPS work without configuration.

## Tech stack

TypeScript · Node.js 22 · Colyseus 0.18 · React 19 · Vite · Motion · pnpm workspaces · Vitest · GitHub Actions

## Run locally

Requirements: Node.js 22+ and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173. The game server runs on port 2567, and Vite proxies `/api` (HTTP and WebSocket) to it.

### Play on other devices

- **Same Wi-Fi:** open the `Network:` address that Vite prints (for example `http://192.168.1.23:5173`) on phones. Allow Node through the firewall if asked. Guest and corporate networks often block device-to-device traffic.
- **Anywhere (temporary link):** run `cloudflared tunnel --url http://localhost:5173` and share the `https://…trycloudflare.com` address. Your computer must stay on while you play.

Set `VITE_SERVER_URL` to point the client at a different game server.

## Tests

```bash
pnpm typecheck
pnpm test
```

- `packages/shared`: board generation is deterministic, unique and balanced across seeds; question filtering never drops the true secret.
- `apps/server`: full games with several simulated clients against a real server: turn order, out-of-turn actions ignored, wrong and correct guesses, win, rematch, joining a running game rejected, no secret leaks.

## Roadmap

See [docs/PLAN.md](docs/PLAN.md): deploy, Expo mobile client sharing the game core, powers, entropy-based bot, voice questions.
