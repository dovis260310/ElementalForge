// Run after build. Exercise the same static routes as co-op clients and verify
// that the file: edition has every texture without a dependency on localhost.
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
const port = 26382,
  base = "http://127.0.0.1:" + port;
const file = await readFile("apps/client/dist/ElementalForge.html", "utf8");
assert.doesNotMatch(file, /["']\/assets\//);
const server = spawn(process.execPath, ["apps/server/dist/index.js"], {
  env: { ...process.env, PORT: String(port), HOST: "127.0.0.1" },
  stdio: "inherit",
});
try {
  for (let i = 0; i < 60; i++) {
    if (
      await fetch(base + "/health").then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await delay(100);
  }
  assert.equal(server.exitCode, null);
  const index = await (await fetch(base)).text();
  const urls = new Set(index.match(/\/assets\/[\w-]+\.(?:js|css)/g));
  assert.equal(urls.size, 2);
  let count = 0;
  for (const path of urls) {
    const response = await fetch(base + path, {
      headers: { "accept-encoding": "gzip" },
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /immutable/);
    const body = Buffer.from(await response.arrayBuffer());
    assert.deepEqual(body, await readFile("apps/client/dist" + path));
    if (path.endsWith(".webp")) {
      assert.ok(
        file.includes("data:image/webp;base64," + body.toString("base64")),
      );
      count++;
    } else {
      assert.equal(response.headers.get("content-encoding"), "gzip");
      for (const url of body.toString().match(/\/assets\/[\w-]+\.webp/g) ?? [])
        urls.add(url);
    }
  }
  assert.ok(count > 0);
  assert.equal((await fetch(base + "/assets/missing.js")).status, 404);
  console.log(
    "PASS: hosted assets, compression, caching and " +
      count +
      " portable textures",
  );
} finally {
  server.kill();
}
