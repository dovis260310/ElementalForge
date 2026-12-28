import * as T from "three";
import monsters from "./art/monsters.webp";
import mage from "./art/wizard.webp";

const shadePlane = new T.PlaneGeometry();
const c = document.createElement("canvas");
c.width = c.height = 64;
const ctx = c.getContext("2d")!,
  gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, "#211009ec");
gradient.addColorStop(0.48, "#23140784");
gradient.addColorStop(1, "#27150600");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 64, 64);
const shadeMat = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(c),
  transparent: true,
  depthWrite: false,
});
export function shadow(w: number, d: number) {
  const m = new T.Mesh(shadePlane, shadeMat);
  m.scale.set(w, d, 1);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.016;
  return m;
}
const loader = new T.TextureLoader();
function skin(url: string) {
  const map = loader.load(url);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
}
const enemies = skin(monsters),
  ally = skin(mage);
// Atlas regions in source pixels, including the irregular gutter between rows.
// Reuse the same gently curved surface for all instances of a character.
function surface(
  n: number,
  x: number,
  y: number,
  w: number,
  h: number,
  width: number,
  height: number,
) {
  const g = new T.PlaneGeometry(width, height, 12, 8);
  const uv = g.getAttribute("uv"),
    pos = g.getAttribute("position");
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    pos.setZ(i, -0.12 * width * (2 * u - 1) ** 2);
    uv.setXY(i, (x + u * w) / n, 1 - (y + (1 - v) * h) / n);
  }
  g.translate(0, height / 2, 0);
  return g;
}
const forms = [
  surface(1254, 59, 26, 516, 548, 1.44, 1.53),
  surface(1254, 625, 121, 620, 324, 2.23, 1.17),
  surface(1254, 4, 598, 618, 616, 1.51, 1.52),
  surface(1254, 625, 585, 626, 656, 1.52, 1.59),
  surface(832, 39, 0, 346, 832, 1.02, 2.45),
  surface(832, 438, 0, 354, 832, 1.04, 2.45),
];
export function character(kind = 4) {
  const group = new T.Group();
  const body = new T.Mesh(forms[kind]!, kind === 4 ? ally : enemies);
  const shade = shadow(kind === 1 ? 1.1 : 1.98, 1.16);
  group.add(body, shade);
  let back = false;
  function pose(
    camera: T.Camera,
    t: number,
    hit: number,
    walking: boolean,
    facing?: number,
  ) {
    const yaw = Math.atan2(
      camera.position.x - group.position.x,
      camera.position.z - group.position.z,
    );
    group.rotation.y = yaw;
    if (kind === 4 && facing !== undefined) {
      back = Math.cos(yaw - facing) < 0;
      body.geometry = forms[back ? 5 : 4]!;
    }
    const gait = Math.sin(t);
    body.position.y =
      kind === 1
        ? 0.69 + 0.14 * gait
        : walking
          ? 0.082 * Math.abs(gait)
          : 0.012;
    body.rotation.z = walking ? 0.044 * gait : 0;
    body.rotation.x = -hit * 0.24;
    body.scale.set(1 + 0.095 * hit, 1 + 0.018 * gait - 0.13 * hit, 1);
    if (kind === 1) body.scale.y += 0.18 * Math.sin(t * 2);
  }
  return Object.assign(group, { pose });
}
