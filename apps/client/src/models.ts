import * as T from "three";
import { part, rock, disc, cone, gem, cube } from "./shapes";
const shadow = (o: T.Object3D, size: number) =>
  part(o, disc, 0x4a8b39, 0, 0.012, 0, size, 0.012, size * 0.74);
export function wizard() {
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
export function beast(k: number) {
  const o = new T.Group(),
    c = [0xc5e151, 0xa15dda, 0x7888a4, 0x3f284e][k]!;
  shadow(o, 0.75);
  part(o, rock, 0x351732, 0, 0.48, 0.533, 0.216, 0.067, 0.065);
  part(o, rock, c, 0, 0.65, 0, 0.67, 0.68, 0.6);
  for (const s of [-1, 1]) {
    part(o, rock, 0x271e40, s * 0.212, 0.75, 0.522, 0.152, 0.166, 0.095);
    part(o, gem, -0xffef85, s * 0.212, 0.75, 0.596, 0.077, 0.094, 0.049);
    part(
      o,
      cube,
      0x302144,
      s * 0.19,
      0.91,
      0.54,
      0.34,
      0.068,
      0.06,
    ).rotation.z = s * 0.36;
    part(o, cone, 0xfff1be, s * 0.12, 0.443, 0.565, 0.052, 0.164).rotation.x =
      Math.PI;
    part(
      o,
      rock,
      k === 0 ? 0x29824f : c,
      s * 0.298,
      0.16,
      0.16,
      0.25,
      0.144,
      0.31,
    ).name = s === 1 ? "footA" : "footB";
    if (k === 0)
      part(
        o,
        rock,
        0x35913f,
        s * 0.21,
        1.23,
        0.04,
        0.16,
        0.38,
        0.16,
      ).rotation.z = -s * 0.85;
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
