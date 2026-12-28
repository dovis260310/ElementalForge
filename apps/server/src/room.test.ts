import { describe, it, expect } from "vitest";
import { ForgeRoom } from "./room.js";
describe("Room configuration", () => {
  it("caps room capacity at four", () => {
    expect(new ForgeRoom().maxClients).toBe(4);
  });
});
