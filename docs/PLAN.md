# Secret Face — MVP plan

Browser multiplayer deduction game inspired by the classic "guess who" mechanic, for 2–6 players.
Working name: **Tajna Twarz** (code name `secret-face`).

## Game rules (MVP)

- A host creates a room and gets a 4-letter code; others join with the code and a nickname. 2–6 players.
- Every game generates a board of **24 characters** built from traits (hair, eyewear, headwear, facial hair, earrings, shirt, eyes). Everyone sees the same board.
- Each player is dealt a **secret character** (unique per player). Only its owner and the server know it.
- Knowledge is **public**: for every player the game shows which characters are still possible for their secret.
- Players act in turn order. On your turn you either:
  - **Ask** another player a trait question ("does it wear glasses?"). The server answers truthfully and crosses out the ruled-out characters on that player's board for everyone.
  - **Guess** another player's secret. Correct: that player is out and you score a point. Wrong: you lose the turn and that character is crossed out.
- Turn timer: 60 s, then the turn is skipped.
- Last player standing wins. Eliminated players spectate with all secrets visible.
- The host can start a rematch in the same room.

## Architecture

```
secret-face/
├─ apps/worker     Cloudflare Worker + one Durable Object per room: sessions, timers, WebSocket protocol
├─ apps/web        React 19 + Vite: lobby, boards, actions, log; SVG avatars
└─ packages/shared Traits, seeded board generator, questions, GameEngine (rules), message contracts
```

- **Server-authoritative.** Clients send intents (`ask`, `guess`, `start`); the server validates turn, phase and targets.
- **Secrets never enter public state.** They live in the engine and are sent to the owner with a private message. Revealed only on elimination or game end.
- **Rules in a pure engine** (`GameEngine`), used by the Durable Object now and by a bot or mobile client later.
- Reconnect: 30 s grace period during a game; after that the player is treated as eliminated.

## Status

- MVP done: rules above, tests, CI, single-origin dev setup, question hints.
- Moved from a Node/Colyseus server to Cloudflare Workers + Durable Objects for free, always-on hosting.
- Added: sounds and effects, accessibility, Playwright e2e in CI, solo mode with entropy-based bots, emoji reactions, PWA, powers, six themed boards, compound questions.

## Phases

1. **MVP (now)** — rules above, local dev with one command, tests for game core and a simulated multi-client game.
2. **Mobile** — Expo client sharing `packages/shared`, playing in the same rooms as the web.
3. **Smarter bots** — bots that use powers and compound questions, with difficulty levels.
4. **Rankings** — match history and ratings stored in the room's SQLite or a separate Durable Object.
5. **Later** — custom boards, teams, bots that use powers.

## Definition of done (MVP)

- `pnpm install && pnpm dev` starts the Worker and web.
- 2–6 players can create/join, play to a winner and start a rematch.
- A player cannot read anyone else's secret from the network traffic.
- Typecheck and tests pass.
