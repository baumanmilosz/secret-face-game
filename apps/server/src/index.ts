import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { ROOM_NAME } from "@secret-face/shared";
import { GameRoom } from "./GameRoom.ts";

const port = Number(process.env.PORT ?? 2567);

const server = new Server({ transport: new WebSocketTransport() });
server.define(ROOM_NAME, GameRoom);

await server.listen(port);
console.log(`Secret Face server listening on ws://localhost:${port}`);
