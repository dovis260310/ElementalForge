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
let source = await read(js[1]);
const style = await read(css[1]);
// Hosted builds keep content-hashed image URLs for browser caching. Replace
// only those exact Vite asset paths in the portable single-file edition.
const images = new Set(source.match(/\/assets\/[\w-]+\.webp/g));
if (!images.size) throw Error("No game textures found in Vite output");
for (const path of images) {
  const bytes = await readFile(new URL(path.slice(1), dir));
  source = source.replaceAll(
    path,
    "data:image/webp;base64," + bytes.toString("base64"),
  );
}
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
