import { ROOM_CODE_ALPHABET, isRoomCode, type CreateRoomResponse } from "@secret-face/shared";

export { GameRoom } from "./GameRoom.ts";

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return [...bytes].map((b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join("");
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/rooms" && request.method === "POST") {
      for (let attempt = 0; attempt < 10; attempt++) {
        const code = randomCode();
        const room = env.GAME_ROOM.get(env.GAME_ROOM.idFromName(code));
        if (await room.init()) return json({ code } satisfies CreateRoomResponse, 201);
      }
      return json({ error: "no_free_code" }, 503);
    }

    const socket = url.pathname.match(/^\/api\/rooms\/([A-Z]{4})\/ws$/);
    if (socket) {
      const code = socket[1]!;
      if (!isRoomCode(code)) return json({ error: "not_found" }, 404);
      return env.GAME_ROOM.get(env.GAME_ROOM.idFromName(code)).fetch(request);
    }

    if (url.pathname === "/api/health") return json({ ok: true });
    if (url.pathname.startsWith("/api/")) return json({ error: "not_found" }, 404);

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
