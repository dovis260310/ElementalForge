import { spawn } from "node:child_process";
const npm = process.env.npm_execpath;
if (!npm) throw new Error("Run through npm run dev.");
const children = ["@elemental-forge/server", "@elemental-forge/client"].map(
  (workspace) =>
    spawn(process.execPath, [npm, "run", "dev", "-w", workspace], {
      stdio: "inherit",
      detached: process.platform !== "win32",
    }),
);
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (!child.pid) continue;
    try {
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
          stdio: "ignore",
        });
      } else process.kill(-child.pid, "SIGTERM");
    } catch {
      /* already exited */
    }
  }
}
process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));
for (const child of children) {
  child.on("error", (error) => {
    console.error(error);
    stop(1);
  });
  child.on("exit", (code) => stop(code ?? 1));
}
