import { readFile } from "node:fs/promises";
import { Server, createEndpoint, createRouter } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { healthStatus, ROOM_NAME } from "@elemental-forge/shared";
import { ForgeRoom } from "./room.js";

const port = Number(process.env.PORT ?? "2567");
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const html = await readFile(
  new URL("../../client/dist/ElementalForge.html", import.meta.url),
  "utf8",
).catch((error: NodeJS.ErrnoException) => {
  if (error.code !== "ENOENT") throw error;
  return "Run npm run build or use the Vite development server.";
});
const gameServer = new Server({
  transport: new WebSocketTransport({ maxPayload: 8192 }),
});
gameServer.router = createRouter({
  play: createEndpoint(
    "/",
    { method: "GET" },
    async () =>
      new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      }),
  ),
  health: createEndpoint("/health", { method: "GET" }, async () =>
    Response.json(healthStatus(), { headers: { "Cache-Control": "no-store" } }),
  ),
});
gameServer.define(ROOM_NAME, ForgeRoom);

await gameServer.listen(port, process.env.HOST ?? "127.0.0.1");
console.log(`Elemental Forge server • http://127.0.0.1:${port}/health`);
