import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";
import type { Phase } from "@secret-face/shared";

export class Player extends Schema {
  @type("string") id = "";
  @type("string") nickname = "";
  @type("boolean") connected = true;
  @type("boolean") alive = true;
  @type("number") score = 0;
  /** Seat order, fixed for a game. */
  @type("number") seat = 0;
  /** Character ids still possible for this player's secret. Public knowledge. */
  @type(["number"]) candidates = new ArraySchema<number>();
  /** -1 while hidden; set when the player is out or the game is over. */
  @type("number") revealedSecret = -1;
}

export class GameState extends Schema {
  @type("string") phase: Phase = "lobby";
  @type("string") hostId = "";
  /** Board is regenerated on clients from this seed. */
  @type("number") seed = 0;
  @type({ map: Player }) players = new MapSchema<Player>();
  @type("string") turnPlayerId = "";
  /** Epoch ms when the current turn times out. */
  @type("number") turnEndsAt = 0;
  @type("string") winnerId = "";
  /** JSON-encoded LogEntry items, newest last. */
  @type(["string"]) log = new ArraySchema<string>();
}
