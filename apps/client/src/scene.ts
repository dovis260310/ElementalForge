import * as T from "three";
import {
  colors,
  type World,
  type Flash,
  type Hero,
} from "@elemental-forge/shared";

const cube = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry(),
  rock = new T.DodecahedronGeometry(),
  cone = new T.ConeGeometry(1, 1, 7),
  disc = new T.CylinderGeometry(1, 1, 1, 32),
  ring = new T.TorusGeometry(1, 0.035, 4, 44);
const palette = new Map<number, T.Material>();
function paint(color: number) {
  if (!palette.has(color))
    palette.set(
      color,
      color < 0
        ? new T.MeshBasicMaterial({ color: -color })
        : new T.MeshLambertMaterial({ color, flatShading: true }),
    );
  return palette.get(color)!;
}
function part(
  parent: T.Object3D,
  g: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const m = new T.Mesh(g, paint(c));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
const shadow = (o: T.Object3D, size: number) =>
  part(o, disc, 0x316354, 0, 0.012, 0, size, 0.012, size * 0.74);
function wizard() {
  const o = new T.Group();
  shadow(o, 0.67);
  part(o, cone, 0x48367a, 0, 0.83, 0, 0.6, 1.5);
  part(o, cone, 0xf3ad51, 0, 0.24, 0, 0.57, 0.27);
  part(o, rock, 0x211c3a, 0, 1.38, 0, 0.42, 0.44, 0.41);
  for (const side of [-1, 1]) {
    part(o, gem, -0xffef9b, 0.135 * side, 1.4, 0.37, 0.046, 0.087, 0.04);
    part(o, rock, 0x6053a7, 0.39 * side, 0.88, 0, 0.2, 0.34, 0.18).rotation.z =
      side * 0.6;
  }
  part(o, disc, 0xe75c41, 0, 1.08, 0, 0.4, 0.18);
  part(o, disc, 0x3c3268, 0, 1.65, 0, 0.81, 0.103, 0.67);
  part(o, disc, 0xe9a663, 0, 1.71, 0, 0.78, 0.037, 0.65);
  part(o, cone, 0x625497, 0, 2.15, 0, 0.55, 0.98);
  part(o, cone, 0x594690, -0.13, 2.56, 0, 0.217, 0.63).rotation.z = 0.64;
  part(o, disc, 0xcc5036, 0, 1.8, 0, 0.49, 0.13);
  part(o, gem, -0xffde84, 0, 1.84, 0.48, 0.09, 0.14, 0.08);
  part(o, disc, 0x754430, 0.66, 0.93, 0.23, 0.055, 1.86);
  part(o, disc, 0xf8bf59, 0.66, 1.8, 0.23, 0.14, 0.16);
  part(o, gem, -0x66ffef, 0.66, 2.12, 0.23, 0.19, 0.31, 0.19).name = "focus";
  return o;
}
function beast(k: number) {
  const o = new T.Group(),
    c = [0x87b944, 0x7835a6, 0x717785, 0x3f284e][k]!;
  shadow(o, 0.75);
  part(o, rock, c, 0, 0.65, 0, 0.67, 0.68, 0.6);
  for (const s of [-1, 1]) {
    part(o, gem, -0xffef85, s * 0.2, 0.68, 0.51, 0.09, 0.12, 0.07);
    if (k === 1)
      part(o, gem, c, s * 0.74, 0.9, 0, 0.49, 0.42, 0.18).rotation.z = s * 0.53;
    else
      part(
        o,
        cone,
        k === 0 ? 0x23684e : 0xf1984b,
        s * 0.33,
        1.24,
        0,
        0.16,
        0.68,
      ).rotation.z = -s * 0.42;
    if (k >= 2) part(o, rock, c, s * 0.65, 0.52, 0, 0.26, 0.37, 0.31);
  }
  if (k === 3) part(o, gem, -0xff522d, 0, 1.2, 0.38, 0.16, 0.35, 0.15);
  return o;
}
export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "low-power",
    alpha: true,
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 150);
  scene.fog = new T.Fog(0x94ccbd, 34, 63);
  scene.add(new T.HemisphereLight(0xfff4df, 0x9fbcd4, 1.64));
  const sun = new T.DirectionalLight(0xffe4af, 2.25);
  sun.position.set(-7, 13, 5);
  scene.add(sun);
  const land = new T.Group();
  let seed = 27;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  part(land, disc, 0x375b61, 0, -1.1, 0, 14.45, 2, 14.45);
  part(land, disc, 0x62a573, 0, -0.1, 0, 14.25, 0.19);
  function circle(x: number, y: number, z: number, r: number, c: number) {
    const m = part(land, ring, c, x, y, z, r, r, 0.18);
    m.rotation.x = -Math.PI / 2;
  }
  circle(0, 0.016, 0, 13, 0xaac486);
  circle(0, 0.02, 0, 3.8, 0x98c778);
  circle(0, 0.02, 0, 3, 0xcce098);
  for (let i = 0; i < 220; i++) {
    const a = rand() * Math.PI * 2,
      r = rand() * 13.8;
    part(
      land,
      rock,
      i % 2 ? 0x77b16d : 0x4e956f,
      Math.sin(a) * r,
      0,
      Math.cos(a) * r,
      0.08 + rand() * 0.4,
      0.019,
      0.12,
    );
  }
  for (let i = 0; i < 56; i++) {
    const a = i * 2.4,
      r = 15 + rand() * 4,
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    if (z > 3) continue;
    const h = 2 + rand() * 5;
    part(land, disc, 0x744e37, x, 0, z, 0.22, h * 0.7);
    for (let j = 0; j < 3; j++)
      part(
        land,
        cone,
        [0x195650, 0x257467, 0x369269][j]!,
        x,
        h * (0.32 + j * 0.21),
        z,
        h * (0.34 - j * 0.05),
        h * 0.62,
      );
  }
  for (let i = 0; i < 27; i++) {
    const x = rand() * 70 - 35,
      z = -20 - rand() * 15,
      h = rand() * 14 + 7;
    part(land, cone, i % 2 ? 0x478084 : 0x679694, x, -2, z, 6, h * 2);
    part(land, cone, 0xc6dcca, x, h * 0.73 - 2, z, 1.64, h * 0.54);
  }
  for (let i = 0; i < 65; i++) {
    const a = i * 2.4,
      x = Math.sin(a) * 14,
      z = Math.cos(a) * 14;
    part(
      land,
      rock,
      0x526c67,
      x,
      -0.18,
      z,
      1.1,
      z > 1 ? 0.48 : rand() * 1.5 + 0.5,
      1,
    );
    if (i % 3 === 0 && z < 2)
      part(land, gem, -0x60ecc9, x, 1, z, 0.34, 1.6, 0.34).rotation.z =
        rand() - 0.5;
  }
  // The gate sits behind the walkable area.
  for (const s of [-1, 1]) {
    part(land, cube, 0x394f60, s * 3, 2, -13, 1.1, 5, 1.3);
    part(land, cube, 0xd6a35e, s * 3, 4.4, -13, 1.4, 0.32, 1.5);
    part(land, gem, -0x91ffe5, s * 3, 5.6, -13, 0.46, 1, 0.46);
  }
  part(land, ring, 0x456378, 0, 2.4, -13, 3.28);
  part(land, ring, -0xffda7c, 0, 2.4, -12.9, 2.94, 2.94, 1);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    part(
      land,
      gem,
      -0xbaffe8,
      2.55 * Math.sin(a),
      2.4 + 2.55 * Math.cos(a),
      -13,
      0.09,
      0.22,
      0.09,
    ).rotation.z = -a;
  }
  // Batch static geometry so trees and stones do not require a draw call per part.
  const groups = new Map<string, T.Mesh[]>();
  for (const m of land.children as T.Mesh<T.BufferGeometry, T.Material>[]) {
    const key = m.geometry.uuid + m.material.uuid;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(m);
  }
  for (const batch of groups.values()) {
    const first = batch[0]!,
      inst = new T.InstancedMesh(first.geometry, first.material, batch.length);
    batch.forEach((m, i) => {
      m.updateMatrix();
      inst.setMatrixAt(i, m.matrix);
    });
    scene.add(inst);
  }
  const portrait = wizard();
  portrait.scale.setScalar(2.1);
  scene.add(portrait);
  const units = new Map<
    string,
    { model: T.Group; bar: T.Mesh; alert: T.Mesh }
  >();
  const particles = new Map<T.Mesh, number>();
  function flash(f: Flash) {
    const dx = f.to.x - f.from.x,
      dz = f.to.z - f.from.z;
    const obj = f.area
      ? part(scene, ring, -f.color, f.to.x, 0.14, f.to.z, f.area, f.area, 0.3)
      : part(
          scene,
          cube,
          -f.color,
          f.from.x + dx / 2,
          1,
          f.from.z + dz / 2,
          0.105,
          0.105,
          Math.hypot(dx, dz),
        );
    if (f.area) obj.rotation.x = -Math.PI / 2;
    else obj.rotation.y = Math.atan2(dx, dz);
    particles.set(obj, performance.now() + 165);
  }
  function resize() {
    const ratio = Math.min(1, 1100 / innerWidth, 840 / innerHeight);
    renderer.setSize(
      Math.floor(innerWidth * ratio),
      Math.floor(innerHeight * ratio),
      false,
    );
  }
  resize();
  window.addEventListener("resize", resize);
  let last = -100;
  function draw(time: number, w?: World, me?: Hero) {
    if (time - last < 32) return;
    last = time;
    const aspect = innerWidth / innerHeight;
    const half = w ? Math.max(11, 10 / aspect) : Math.max(5, 5 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    portrait.visible = !w;
    if (!w) {
      const x = aspect > 1 ? half * aspect * 0.42 : 0;
      portrait.position.set(Math.min(x, 9), 0, -3);
      portrait.rotation.y = -0.45 + Math.sin(time / 1700) * 0.12;
      camera.position.set(0, 7, 17);
      camera.lookAt(0, 2.8, -3);
    } else {
      const x = (me?.x ?? 0) * 0.74,
        z = (me?.z ?? 0) * 0.74;
      camera.position.set(x, 24, z + 17);
      camera.lookAt(x, 0, z);
    }
    const seen = new Set<string>();
    for (const u of w ? [...w.players, ...w.enemies] : []) {
      const enemy = "kind" in u,
        boss = enemy && u.kind === 3;
      seen.add(u.id);
      let a = units.get(u.id);
      if (!a) {
        const model = enemy ? beast(u.kind) : wizard();
        model.position.set(u.x, 0, u.z);
        if (boss) model.scale.setScalar(2.15);
        scene.add(model);
        const bar = part(
          scene,
          cube,
          enemy ? -0xff6153 : u === me ? -0xffdb67 : -0x7bfcf5,
          0,
          0,
          0,
          1,
        );
        const alert = part(
          scene,
          disc,
          -0xed573c,
          0,
          0.055,
          0,
          3.5,
          0.022,
          3.5,
        );
        a = { model, bar, alert };
        units.set(u.id, a);
      }
      const { model, bar, alert } = a;
      if (
        !enemy &&
        Math.hypot(u.x - model.position.x, u.z - model.position.z) > 0.04
      )
        model.rotation.y = Math.atan2(
          u.x - model.position.x,
          u.z - model.position.z,
        );
      model.position.x += (u.x - model.position.x) * 0.56;
      model.position.z += (u.z - model.position.z) * 0.56;
      model.position.y =
        enemy && u.kind === 1 ? 0.38 + Math.sin(time / 130) * 0.2 : 0;
      model.visible = bar.visible = u.hp > 0;
      if (enemy && me) model.rotation.y = Math.atan2(me.x - u.x, me.z - u.z);
      if (!enemy)
        (model.getObjectByName("focus") as T.Mesh).material = paint(
          -colors[u.book[u.slot]![0]]!,
        );
      bar.scale.set(((boss ? 3 : 1.3) * u.hp) / u.max, 0.085, 0.09);
      bar.position.set(
        model.position.x,
        boss ? 4 : enemy ? 2 : 3,
        model.position.z,
      );
      alert.visible = enemy && u.warning > 0;
      if (enemy) alert.position.set(u.aim.x, 0.055, u.aim.z);
    }
    for (const [id, a] of units)
      if (!seen.has(id)) {
        scene.remove(a.model, a.bar, a.alert);
        units.delete(id);
      }
    for (const [obj, end] of particles)
      if (time > end) {
        scene.remove(obj);
        particles.delete(obj);
      }
    renderer.render(scene, camera);
  }
  return { draw, flash };
}
