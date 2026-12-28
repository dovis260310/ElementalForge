import { gzipSync } from "node:zlib";
import { readFile, readdir } from "node:fs/promises";
import { Server, createEndpoint, createRouter } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { healthStatus, ROOM_NAME } from "@elemental-forge/shared";
import { ForgeRoom } from "./room.js";

const port = Number(process.env.PORT ?? "2567");
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const html = await readFile(
  new URL("../../client/dist/index.html", import.meta.url),
  "utf8",
).catch((error: NodeJS.ErrnoException) => {
  if (error.code !== "ENOENT") throw error;
  return "Run npm run build or use the Vite development server.";
});
// Serve only files in the Vite output at startup. No request path is used
// for a filesystem lookup, and the offline HTML remains a separate artifact.
const assetDir = new URL("../../client/dist/assets/", import.meta.url);
const assets = new Map<
  string,
  {
    type: string;
    bytes: Uint8Array<ArrayBuffer>;
    gzip?: Uint8Array<ArrayBuffer>;
  }
>();
const names = await readdir(assetDir).catch((e: NodeJS.ErrnoException) => {
  if (e.code !== "ENOENT") throw e;
  return [];
});
for (const name of names) {
  if (!/^[\w-]+\.(js|css|webp)$/.test(name)) continue;
  const bytes = new Uint8Array(await readFile(new URL(name, assetDir)));
  const type = name.endsWith(".js")
    ? "text/javascript"
    : name.endsWith(".css")
      ? "text/css"
      : "image/webp";
  assets.set(name, {
    type,
    bytes,
    gzip: type === "image/webp" ? undefined : new Uint8Array(gzipSync(bytes)),
  });
}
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
  asset: createEndpoint("/assets/:file", { method: "GET" }, async (ctx) => {
    const item = assets.get(ctx.params.file);
    if (!item) return new Response(null, { status: 404 });
    const compressed =
      item.gzip &&
      /(?:^|,)\s*gzip\s*(?:,|$)/i.test(
        ctx.request?.headers.get("accept-encoding") ?? "",
      );
    return new Response(compressed ? item.gzip : item.bytes, {
      headers: {
        "Content-Type": item.type,
        "Cache-Control": "public, max-age=31536000, immutable",
        Vary: "Accept-Encoding",
        ...(compressed ? { "Content-Encoding": "gzip" } : {}),
      },
    });
  }),
  health: createEndpoint("/health", { method: "GET" }, async () =>
    Response.json(healthStatus(), { headers: { "Cache-Control": "no-store" } }),
  ),
});
gameServer.define(ROOM_NAME, ForgeRoom);

await gameServer.listen(port, process.env.HOST ?? "127.0.0.1");
console.log(`Elemental Forge server • http://127.0.0.1:${port}/health`);
