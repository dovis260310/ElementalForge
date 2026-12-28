import * as T from "three";
export const cube = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry(),
  rock = new T.DodecahedronGeometry(),
  cone = new T.ConeGeometry(1, 1, 7),
  disc = new T.CylinderGeometry(1, 1, 1, 12),
  ring = new T.TorusGeometry(1, 0.035, 4, 44);
const palette = new Map<number, T.Material>();
export function paint(color: number) {
  if (!palette.has(color))
    palette.set(
      color,
      color < 0
        ? new T.MeshBasicMaterial({ color: -color })
        : new T.MeshLambertMaterial({ color, flatShading: false }),
    );
  return palette.get(color)!;
}
export function part(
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
