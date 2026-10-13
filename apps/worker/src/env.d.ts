interface Env {
  ASSETS: Fetcher;
  GAME_ROOM: DurableObjectNamespace<import("./GameRoom.ts").GameRoom>;
}
