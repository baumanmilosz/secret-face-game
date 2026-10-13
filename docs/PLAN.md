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
├─ apps/server     Colyseus 0.18 room: authoritative rules, secrets kept server-side only
├─ apps/web        React 19 + Vite: lobby, boards, actions, log; SVG avatars
└─ packages/shared Traits, seeded board generator, questions, answer logic, message contracts
```

- **Server-authoritative.** Clients send intents (`ask`, `guess`, `start`); the server validates turn, phase and targets.
- **Secrets never enter synced state.** They live in a server-side map and are sent to the owner with a private message. Revealed only on elimination or game end.
- **Shared logic** is used by the server now and by the bot and hint system later.
- Reconnect: 30 s grace period during a game; after that the player is treated as eliminated.

## Status

- MVP done: rules above, tests, CI, single-origin dev setup, question hints.

## Phases

1. **MVP (now)** — rules above, local dev with one command, tests for game core and a simulated multi-client game.
2. **Powers** — one-time abilities: Scan (reveal one trait), Double question, Block.
3. **Bot and hints** — entropy-based question picker; solo mode vs bot; "this question rules out ~40%" hint.
4. **Release** — deploy (server on Fly.io/Railway, web on a static host), sounds, animations, mobile polish, name and branding.
5. **Later** — themed boards, custom boards, teams, natural-language questions answered by an LLM.

## Definition of done (MVP)

- `pnpm install && pnpm dev` starts server and web.
- 2–6 players can create/join, play to a winner and start a rematch.
- A player cannot read anyone else's secret from the network traffic.
- Typecheck and tests pass.
