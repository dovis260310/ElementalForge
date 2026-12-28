import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { Client } from "@colyseus/sdk";
const port = 26381;
const server = spawn(process.execPath, ["apps/server/dist/index.js"], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) },
  stdio: "inherit",
});
const rooms = [];
async function until(check) {
  for (let i = 0; i < 65; i++) {
    if (await check()) return;
    await wait(80);
  }
  throw Error("Timed out: " + String(check));
}
try {
  await until(() =>
    fetch("http://127.0.0.1:" + port + "/health")
      .then((r) => r.ok)
      .catch(() => false),
  );
  assert.equal(server.exitCode, null);
  const client = new Client("ws://127.0.0.1:" + port);
  const freeShots = new Map(),
    snapshots = new Map(),
    defeats = new Map();
  function watch(r) {
    rooms.push(r);
    r.onMessage("world", (w) => snapshots.set(r, w));
    r.onMessage("fx", (events) => {
      const miss = events.find(
        (event) => event.kind === "cast" && !event.victim && event.height > 4,
      );
      if (miss) freeShots.set(r, miss);
      const kill = events.find((event) => event.kind === "defeat");
      if (kill) defeats.set(r, kill.victim);
    });
    return r;
  }
  const host = watch(await client.create("forge", { name: "A" }));
  const join = () => client.joinById(host.roomId, { name: "B" });
  const guest = watch(await join());
  watch(await join());
  watch(await join());
  await until(() => rooms.every((r) => snapshots.get(r)?.players.length === 4));
  await assert.rejects(join());
  guest.send("action", ["start"]);
  guest.send("action", ["input", 1, 0, false]);
  await until(() => snapshots.get(host).players[1].x > 1.5);
  assert.equal(snapshots.get(host).phase, "camp");
  guest.send("action", ["craft", [4, 0, 2, 3, 0]]);
  await until(() => snapshots.get(host).players[1].slot === 1);
  const old = rooms.pop();
  await old.leave();
  await until(() => snapshots.get(host).players.length === 3);
  watch(await join());
  host.send("action", ["input", 0, 0, true, 0, 0.65, false]);
  await until(() => rooms.every((r) => freeShots.has(r)));
  assert.equal(new Set(rooms.map((r) => freeShots.get(r).height)).size, 1);
  host.send("action", ["input", 0, 0, false, 0, 0, false]);
  host.send("action", ["start"]);
  await until(() => rooms.every((r) => snapshots.get(r)?.phase === "hunt"));
  for (let i = 0; i < 32 && !defeats.has(host); i++) {
    host.send("action", ["input", 0, 0, true, 0, -0.095, false]);
    await wait(100);
  }
  await until(() => rooms.every((r) => defeats.has(r)));
  assert.equal(new Set(rooms.map((r) => defeats.get(r))).size, 1);
  console.log(
    "PASS: four seats, full room rejection, movement, host gate, crafting, leave/rejoin, free cast and synced first-person kill",
  );
} finally {
  await Promise.allSettled(rooms.map((r) => r.leave()));
  server.kill();
}
