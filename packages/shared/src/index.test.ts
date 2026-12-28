import { describe, expect, it } from "vitest";
import {
  healthStatus,
  MAX_PLAYERS,
  ROOM_NAME,
  PROTOCOL_VERSION,
} from "./index.js";

describe("Shared protocol", () => {
  it("declares the intended room and capacity", () => {
    expect(ROOM_NAME).toBe("forge");
    expect(MAX_PLAYERS).toBe(4);
  });
  it("returns fresh health responses without mutable shared state", () => {
    const first = healthStatus();
    expect(first).toEqual({
      status: "ok",
      protocolVersion: PROTOCOL_VERSION,
      maxPlayers: 4,
    });
    expect(healthStatus()).not.toBe(first);
  });
});
