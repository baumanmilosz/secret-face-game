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

Open http://localhost:5173. The game server runs on port 2567, and Vite proxies `/api` (HTTP and WebSocket) to it, so the whole game lives on a single origin.

### Play on other devices

- **Same Wi-Fi:** open `http://<your-computer-ip>:5173` on phones (macOS: `ipconfig getifaddr en0`, Windows: `ipconfig`). Allow Node through the firewall if asked. Guest and corporate networks often block device-to-device traffic.
- **Anywhere (temporary link):** run `cloudflared tunnel --url http://localhost:5173` and share the `https://…trycloudflare.com` address. Your computer must stay on while you play.

Set `VITE_SERVER_URL` to point the client at a different game server.

## Checks

```bash
pnpm typecheck
pnpm test        # game core + simulated multi-client games against a real server
```

## Roadmap

See [docs/PLAN.md](docs/PLAN.md): powers, entropy-based bot and hints, deploy, themed boards.
