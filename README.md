# Tajna Twarz (Secret Face)

Browser multiplayer deduction game for 2–6 players. Everyone gets a secret face from a shared board of 24 generated characters. Ask other players trait questions, cross out faces, and guess their secrets. Last undiscovered face wins.

## Stack

- **Server:** Node 22, TypeScript, [Colyseus](https://colyseus.io) 0.18 (authoritative rooms, state sync over WebSocket)
- **Web:** React 19, Vite, Motion, procedural SVG avatars
- **Shared:** traits, seeded board generator, questions and answer logic used by both sides
- pnpm workspaces, Vitest

```
apps/server      Colyseus GameRoom (rules, turn timer, secrets kept server-side)
apps/web         React client (home, lobby, game)
packages/shared  Game core and message contracts
docs/PLAN.md     Rules, architecture and roadmap
```

## Run locally

```bash
pnpm install
pnpm dev
```

- Web: http://localhost:5173
- Server: ws://localhost:2567

To play from phones on the same Wi-Fi, open `http://<your-computer-ip>:5173`. The client connects to port 2567 on the same host by default; override it with `VITE_SERVER_URL`.

## Checks

```bash
pnpm typecheck
pnpm test        # game core + simulated multi-client games against a real server
```

## Roadmap

See [docs/PLAN.md](docs/PLAN.md): powers, entropy-based bot and hints, deploy, themed boards.
