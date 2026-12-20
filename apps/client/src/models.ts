import * as T from "three";
import { part, rock, disc, cone, gem, cube } from "./shapes";
const shadow = (o: T.Object3D, size: number) =>
  part(o, disc, 0x915035, 0, 0.012, 0, size, 0.012, size * 0.74);
const soft = new T.SphereGeometry(1, 12, 9);
const hair = new T.IcosahedronGeometry(1, 0);
const coat = new T.CylinderGeometry(0.26, 0.33, 1, 12);
export function wizard() {
  const o = new T.Group();
  shadow(o, 0.48);
  const tan = 0xf2aa70,
    ink = 0x262343,
    blue = 0x116889,
    bronze = 0xc26c33,
    gold = 0xffbd40;
  for (const s of [-1, 1]) {
    part(o, disc, ink, s * 0.15, 0.51, 0, 0.126, 0.69, 0.135).rotation.z =
      s * 0.08;
    part(o, disc, 0x603345, s * 0.18, 0.24, 0, 0.146, 0.27, 0.157);
    part(o, disc, bronze, s * 0.18, 0.355, 0, 0.15, 0.054, 0.157);
    part(o, soft, 0x44253b, s * 0.18, 0.123, 0.052, 0.161, 0.134, 0.228);
    part(o, soft, 0x30233a, s * 0.18, 0.062, 0.052, 0.177, 0.052, 0.234);
    part(o, disc, blue, s * 0.346, 1.24, 0, 0.134, 0.364, 0.141).rotation.z =
      s * 0.35;
    part(o, disc, gold, s * 0.401, 1.08, 0, 0.138, 0.053, 0.14).rotation.z =
      s * 0.35;
    part(o, disc, tan, s * 0.45, 0.985, 0, 0.097, 0.224, 0.1).rotation.z =
      s * 0.35;
    part(o, soft, 0x503048, s * 0.5, 0.827, 0.04, 0.124, 0.148, 0.13);
    part(
      o,
      disc,
      0x56354a,
      s * 0.478,
      0.913,
      0,
      0.118,
      0.092,
      0.126,
    ).rotation.z = s * 0.35;
    part(o, soft, tan, s * 0.35, 1.81, 0, 0.094, 0.121, 0.072);
  }
  part(o, coat, blue, 0, 1.129, 0, 1, 0.688, 0.77);
  part(o, coat, 0x254570, 0, 0.829, 0, 1.12, 0.203, 0.88);
  part(o, disc, 0x6d3c38, 0, 0.941, 0, 0.334, 0.136, 0.26);
  part(o, cube, gold, 0, 0.935, 0.26, 0.136, 0.116, 0.05);
  part(o, soft, 0xfc912c, 0, 1.462, 0, 0.373, 0.134, 0.355);
  part(o, soft, tan, 0, 1.883, 0, 0.38, 0.398, 0.355);
  part(o, soft, 0x422238, 0, 2.036, -0.093, 0.439, 0.438, 0.414);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    part(
      o,
      hair,
      i % 3 ? 0x3c2030 : 0x572d32,
      0.325 * Math.sin(a),
      2.142 + 0.068 * Math.sin(7 * a),
      0.252 * Math.cos(a),
      0.188,
      0.296,
      0.178,
    ).rotation.z = 0.87 * Math.sin(a) + 0.4;
  }
  for (let i = -2; i <= 2; i++)
    part(
      o,
      hair,
      0x45212a,
      i * 0.115,
      2.279,
      0.018,
      0.139,
      0.357 - 0.043 * Math.abs(i),
      0.215,
    ).rotation.z = -0.52 + i * -0.23;
  for (const s of [-1, 1]) {
    part(o, soft, ink, 0.143 * s, 1.85, 0.328, 0.052, 0.084, 0.026);
    part(o, soft, -0xffffff, 0.143 * s - 0.012, 1.881, 0.354, 0.016);
    part(o, soft, 0xde805a, 0.231 * s, 1.771, 0.257, 0.054, 0.029, 0.02);
    part(
      o,
      cube,
      0x552635,
      s * 0.147,
      1.958,
      0.322,
      0.121,
      0.029,
      0.026,
    ).rotation.z = 0.12 * s;
    part(
      o,
      disc,
      bronze,
      s * 0.212,
      1.217,
      0.165,
      0.044,
      0.51,
      0.052,
    ).rotation.z = -0.14 * s;
  }
  part(o, soft, 0x893a31, 0, 1.699, 0.307, 0.049, 0.014, 0.013);
  // Ochre travel pack with a clasp, roll and a small brass star.
  part(o, cube, bronze, 0, 1.173, -0.33, 0.608, 0.586, 0.317);
  part(o, soft, 0xe19424, 0, 1.273, -0.445, 0.342, 0.2, 0.129);
  part(o, cube, gold, 0, 1.155, -0.575, 0.097, 0.127, 0.035);
  part(o, disc, 0x1d4962, 0, 1.481, -0.344, 0.116, 0.764, 0.116).rotation.z =
    Math.PI / 2;
  part(o, disc, 0x6a4232, 0.525, 0.934, 0.142, 0.047, 1.75, 0.047);
  part(o, disc, gold, 0.525, 1.766, 0.142, 0.103, 0.149, 0.103);
  part(o, gem, -0x5fffe7, 0.525, 1.99, 0.142, 0.143, 0.265, 0.143).name =
    "focus";
  for (const s of [-1, 1])
    part(
      o,
      gem,
      gold,
      0.525 + s * 0.125,
      1.85,
      0.142,
      0.038,
      0.195,
      0.046,
    ).rotation.z = -s * 0.54;
  return o;
}
export function beast(k: number) {
  const o = new T.Group(),
    c = [0x59c18a, 0xae57ba, 0x709bb4, 0x42265f][k]!;
  shadow(o, 0.75);
  part(o, rock, 0x351732, 0, 0.48, 0.533, 0.216, 0.067, 0.065);
  part(o, soft, c, 0, 0.65, 0, 0.67, 0.68, 0.6);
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
