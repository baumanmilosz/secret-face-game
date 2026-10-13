# Tajna Twarz (Secret Face)

[![CI](https://github.com/baumanmilosz/secret-face-game/actions/workflows/ci.yml/badge.svg)](https://github.com/baumanmilosz/secret-face-game/actions/workflows/ci.yml)

**▶ Play: [secret-face.mimidev.workers.dev](https://secret-face.mimidev.workers.dev)**

Real-time multiplayer deduction game for the browser, built for phones. 2–6 players each get a secret face from a shared board of 24 procedurally generated characters. Ask other players about traits, watch their boards narrow down, and guess their secret before they guess yours. Last undiscovered face wins.

<p>
  <img src="docs/screenshots/home.png" width="200" alt="Home screen" />
  <img src="docs/screenshots/lobby.png" width="200" alt="Lobby with room code" />
  <img src="docs/screenshots/game.png" width="200" alt="Asking a question with answer split hints" />
  <img src="docs/screenshots/guess.png" width="200" alt="Guess mode" />
</p>

## Features

- **Rooms with a 4-letter code** and a share link, no accounts needed.
- **Solo mode in one click:** play against bots that pick the most informative question (highest-entropy YES/NO split) using only public information.
- **Server-authoritative rules:** turns, 60 s timer, questions answered by the server, guesses, elimination, rematch.
- **Secrets never leave the server** until a player is eliminated or the game ends; each player receives only their own.
- **Public deduction:** every player's remaining candidates are visible to all, with animated card flips.
- **Powers, once per game:** 🔍 Scan reveals the exact value of one trait, ⏩ Double gives an extra action, ⛔ Block makes an opponent skip their next turn.
- **Compound questions:** combine two questions with AND / OR ("Czy nosi okulary i ma brodę?") in a builder that previews the YES / NO split before you ask.
- **Question hints:** each question shows how many faces would remain for YES / NO; questions with a known answer are disabled.
- **Six themed boards:** people, wizard school, pirates, robots, monsters and animals, each with its own traits, questions, names and hand-drawn SVG avatars; the host picks the theme in the lobby.
- **Procedural SVG avatars** generated from traits, on a seeded, balanced board (every question splits the board).
- **Resilient sessions:** reload the page or let the phone sleep and you rejoin the same seat (30 s grace period).
- **Mobile-first UI:** your-turn vibration and tab title, share sheet, safe-area aware layout.
- **Sound and feel:** synthesized sound effects with a mute toggle, confetti on hits and wins.
- **Installable (PWA):** add to the home screen and play full-screen; cached app shell for instant reloads; rich link previews when sharing a room.
- **Emoji reactions** that float over a player's tab, relayed live and never stored.
- **Accessible:** screen reader announcements for game events, keyboard focus styles, reduced-motion support.

## Architecture

Runs entirely on Cloudflare: a Worker serves the frontend and the API, and each room is a **Durable Object**, a single stateful instance that every player with the same code connects to over WebSocket.

```mermaid
flowchart LR
  subgraph Phone["Browser (phone / desktop)"]
    UI["React 19 + Motion<br/>apps/web"]
  end
  subgraph CF["Cloudflare"]
    Worker["Worker<br/>static assets · POST /api/rooms"]
    subgraph DO["Durable Object per room code"]
      Room["GameRoom<br/>sessions · timers"]
      Engine["GameEngine<br/>packages/shared"]
    end
  end

  UI -- "HTTPS: page, create room" --> Worker
  UI <-- "WebSocket /api/rooms/:code/ws<br/>intents ⇄ public state + own secret" --> Room
  Worker -- "routes by code" --> Room
  Room --> Engine
```

```
apps/worker      Cloudflare Worker + GameRoom Durable Object: sessions, reconnect, turn timer, rate limit
apps/web         React client: home, lobby, game
packages/shared  Framework-free game core: traits, board generator, questions, GameEngine, protocol
docs/PLAN.md     Rules, architecture and roadmap
```

## Design decisions

- **Rules live in a pure engine.** `GameEngine` has no transport or framework code: methods validate intents and mutate state, time is passed in. It is unit-tested in isolation and reusable by a bot or a mobile client.
- **Authoritative server, intent-only clients.** Clients send what they want to do, never outcomes. The server checks phase, turn and target, so a modified client cannot cheat.
- **Secrets outside public state.** Broadcast state is built from the public part only; each secret goes to its owner in a private message. Tests assert no player ever receives someone else's secret.
- **One Durable Object per room.** Cloudflare routes every player with the same code to the same single-threaded instance, so there are no race conditions and no external store. Idle rooms close after 20 minutes to stay within the free plan.
- **Session tokens instead of accounts.** Joining returns a player id and a random token kept in `sessionStorage`; reconnecting with them restores the seat and the secret.
- **Bots are just another client of the engine.** `chooseBotMove` sees only public state, so a bot cannot cheat, and the same code can power hints or offline play later.
- **Themes are data.** A theme is a list of traits with weighted values, Polish questions and names; questions, board generation, balance checks, Scan, hints and the bot all derive from it, so a new theme is one data file plus one SVG renderer.
- **Board from a seed.** State carries one number; every client regenerates the identical board. Small payloads, deterministic tests.
- **Single origin.** Page, API and WebSocket share one origin in production and in dev (Vite proxies `/api` to the local Worker), so LAN play, tunnels and HTTPS just work.

## Tech stack

TypeScript · Cloudflare Workers · Durable Objects · React 19 · Vite · Motion · Web Audio · pnpm workspaces · Vitest · Playwright · GitHub Actions

## Run locally

Requirements: Node.js 22+ and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173. `pnpm dev` starts the Worker locally (`wrangler dev` on port 8787, with Durable Objects) and Vite, which proxies `/api` to it.

### Play on other devices

- **Same Wi-Fi:** open the `Network:` address that Vite prints (for example `http://192.168.1.23:5173`) on phones. Allow Node through the firewall if asked.
- **Anywhere (temporary link):** run `cloudflared tunnel --url http://localhost:5173` and share the `https://…trycloudflare.com` address.

## Deploy

The app deploys as one Worker on the Cloudflare free plan.

- **From your machine:** `npx wrangler login` (inside `apps/worker`), then `pnpm run deploy` in the repo root.
- **From GitHub:** add repository secrets `CLOUDFLARE_API_TOKEN` (template "Edit Cloudflare Workers") and `CLOUDFLARE_ACCOUNT_ID`. Every push to `main` that passes CI deploys automatically.

## Tests

```bash
pnpm typecheck
pnpm test
pnpm --filter @secret-face/web e2e   # first run: pnpm --filter @secret-face/web exec playwright install chromium
```

- `packages/shared`: every theme is well formed and generates deterministic, unique, valid and balanced boards; filtering never drops the true secret; bots finish games in every theme; engine rules for joining, turns, asks, wrong and correct guesses, timeouts, leaving, winning and rematch.
- `packages/shared` (compound questions): Polish labels, invalid combinations rejected (same question, AND on one trait, other theme, malformed ids), AND / OR logic on every theme, engine filtering.
- `packages/shared` (powers): scan filters to the revealed value and uses the action, each power works once and only on your turn, double grants exactly one extra action, block skips exactly one turn (also with three players), timeouts drop an unused bonus, rematch restores powers.
- `packages/shared` (bot): entropy maths, bot management rules, bots always pick a maximally informative question, and games with every seat on the bot strategy always finish.
- `apps/worker`: starts the real Worker with `wrangler dev` and plays full games over WebSockets: room creation, unknown rooms, late joins rejected, reconnect with a session token, forged tokens rejected, no secret leaks, a bot taking its own turn.
- `apps/web` (Playwright e2e, in CI): full two-player game with rematch, ask + reload resume, one-click solo game with a bot, theme selection, compound questions, reactions, block and scan powers, installability (manifest, icons, service worker), unknown room error.

## Roadmap

See [docs/PLAN.md](docs/PLAN.md): Expo mobile client sharing the game core, rankings, bots using powers and compound questions.
