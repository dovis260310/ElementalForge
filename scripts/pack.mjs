// Produce one self-contained client for double-click solo or same-origin hosting.
import { readFile, writeFile } from "node:fs/promises";
const dir = new URL("../apps/client/dist/", import.meta.url);
const read = (path) => readFile(new URL(path, dir), "utf8");
let html = await read("index.html");
const js = html.match(
  /<script[^>]*src="\/(assets\/[^"]+\.js)"[^>]*><\/script>/,
);
const css = html.match(/<link[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/);
if (!js || !css) throw Error("Expected one Vite script and stylesheet");
const source = await read(js[1]),
  style = await read(css[1]);
html = html
  .replace(
    js[0],
    () =>
      '<script type="module">' +
      source.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(css[0], () => "<style>" + style + "</style>");
await writeFile(new URL("ElementalForge.html", dir), html);
