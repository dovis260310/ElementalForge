import * as T from "three";
import {
  colors,
  floorHeight,
  targetHeight,
  type Flash,
  type Point,
} from "@elemental-forge/shared";
import { gem, part, disc, rock, ring, cone, paint, cube } from "./shapes";

const V = T.Vector3;
function auraTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [r, a] of [
    [0, 1],
    [0.12, 0.85],
    [0.32, 0.42],
    [0.58, 0.14],
    [1, 0],
  ] as const)
    g.addColorStop(r, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(c);
}
// One transparent seal shared by all finishers.
function sealTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.translate(128, 128);
  ctx.strokeStyle = "#fff7ae";
  ctx.lineWidth = 3.5;
  for (const r of [115, 97, 66]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    if (i % 3 === 0) ctx.strokeRect(-66, -66, 132, 132);
    ctx.beginPath();
    ctx.moveTo(0, 99);
    ctx.lineTo(5, 108);
    ctx.lineTo(0, 122);
    ctx.lineTo(-5, 108);
    ctx.closePath();
    ctx.stroke();
  }
  return new T.CanvasTexture(c);
}
const sealMaterial = new T.MeshBasicMaterial({
  map: sealTexture(),
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
});
const sealPlane = new T.PlaneGeometry();
const texture = auraTexture();
function glow(parent: T.Object3D, size: number, color: number) {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      color,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  parent.add(m);
  m.scale.setScalar(size);
  return m;
}
export function staffRig(camera: T.PerspectiveCamera) {
  const rig = new T.Group(),
    wand = new T.Group(),
    orb = new T.Group();
  camera.add(rig);
  rig.add(wand, orb);
  const brass = 0xffbd50,
    leather = 0x663827;
  const rod = (c: number, y: number, r: number, h: number) =>
    part(wand, disc, c, 0, y, 0, r, h, r);
  rod(leather, -0.42, 0.033, 0.89);
  for (let i = 0; i < 8; i++)
    rod(
      i % 2 ? 0x432335 : 0x93503e,
      -0.11 - i * 0.049,
      0.039,
      0.047,
    ).rotation.z = 0.13;
  for (const y of [-0.46, -0.085, -0.052, 0.016]) rod(brass, y, 0.046, 0.024);
  part(wand, cone, brass, 0, 0.028, 0, 0.068, 0.112).rotation.z = Math.PI;
  const jewel = part(wand, gem, 0xfa6326, 0, 0.184, 0, 0.072, 0.13, 0.072);
  const light = glow(wand, 0.47, 0xff822b);
  light.position.y = 0.19;
  const arc = part(wand, ring, brass, 0, 0.19, 0, 0.132, 0.164, 0.23);
  const halo = part(wand, ring, -0xffffbf, 0, 0.19, 0, 0.119, 0.15, 0.08);
  for (const s of [-1, 1]) {
    part(
      wand,
      gem,
      brass,
      s * 0.105,
      0.091,
      0,
      0.034,
      0.123,
      0.039,
    ).rotation.z = -s * 0.57;
    part(
      wand,
      gem,
      brass,
      s * 0.138,
      0.259,
      0,
      0.026,
      0.082,
      0.026,
    ).rotation.z = -s * 0.3;
  }
  part(wand, gem, -0xfff1ac, 0, 0.37, 0, 0.029, 0.048, 0.028);
  part(wand, rock, 0x553452, 0, -0.316, 0.03, 0.085, 0.09, 0.081);
  for (let i = 0; i < 3; i++)
    part(
      wand,
      rock,
      0x8d513a,
      -0.024,
      -0.27 - 0.036 * i,
      0.07,
      0.062,
      0.024,
      0.033,
    );
  part(wand, disc, brass, 0, -0.407, 0.03, 0.088, 0.043, 0.083);
  part(
    wand,
    cone,
    0x423570,
    0.01,
    -0.594,
    0.051,
    0.175,
    0.39,
    0.148,
  ).rotation.z = Math.PI + 0.11;
  const fire = glow(orb, 0.42, 0xff9d35);
  const orbCore = part(orb, gem, -0xffffff, 0, 0, 0, 0.049, 0.076, 0.049);
  const sigil = part(orb, ring, -0xffdf89, 0, -0.066, 0, 0.118, 0.118, 0.062);
  sigil.rotation.x = Math.PI * 0.42;
  const sigil2 = part(orb, ring, -0xffca69, 0, -0.064, 0, 0.105, 0.105, 0.067);
  sigil2.rotation.x = Math.PI * 0.42;
  const runes: T.Mesh[] = [];
  for (let i = 0; i < 8; i++)
    runes.push(part(orb, gem, -0xfff6b1, 0, 0, 0, 0.009, 0.022, 0.009));
  part(orb, rock, 0x613449, 0, -0.165, 0.022, 0.103, 0.052, 0.109);
  for (let i = -1; i <= 2; i++) {
    part(
      orb,
      rock,
      0x945038,
      i * 0.039 - 0.034,
      -0.143,
      -0.062,
      0.024,
      0.032,
      0.065,
    ).rotation.x = 0.58;
  }
  part(
    orb,
    rock,
    0x99543d,
    0.089,
    -0.121,
    0.054,
    0.036,
    0.068,
    0.043,
  ).rotation.z = -0.52;
  part(orb, disc, brass, -0.029, -0.212, 0.065, 0.084, 0.05, 0.085).rotation.z =
    -0.46;
  part(
    orb,
    disc,
    0x483875,
    -0.096,
    -0.346,
    0.102,
    0.11,
    0.25,
    0.114,
  ).rotation.z = -0.46;
  let fired = -1000;
  return {
    origin: () => jewel.getWorldPosition(new V()),
    kick: (t: number) => {
      fired = t;
    },
    update: (
      t: number,
      element: number,
      other: number,
      moving: number,
      visible: boolean,
    ) => {
      rig.visible = visible;
      const c = colors[element]!,
        c2 = colors[other]!;
      const snap = Math.exp(-Math.max(0, t - fired) / 95);
      const thin = Math.min(1, camera.aspect / 1.18),
        side = Math.min(1, camera.aspect / 1.64);
      const sway =
        0.006 * Math.sin(t * 0.002) + moving * 0.012 * Math.sin(t * 0.013);
      rig.scale.setScalar(thin);
      wand.position.set(
        (0.55 * side) / thin + sway,
        -0.167 + sway - 0.045 * snap,
        -0.71 / thin + 0.04 * snap,
      );
      wand.rotation.set(-0.21 - 0.6 * snap, 0.05, 0.21 + 0.05 * snap);
      orb.position.set(
        (-0.49 * side) / thin + sway,
        -0.201 - sway + 0.055 * snap,
        -0.66 / thin,
      );
      jewel.material = paint(c);
      jewel.rotation.y = t * 0.0033;
      jewel.position.y = 0.19 + 0.012 * Math.sin(t * 0.004);
      light.material.color.setHex(c);
      light.material.opacity = 0.82 + snap * 0.18;
      halo.material = paint(-c2);
      arc.rotation.y = 0.23 * Math.sin(t * 0.002);
      fire.material.color.setHex(c);
      fire.scale.setScalar(0.39 + 0.035 * Math.cos(t * 0.005) + snap * 0.22);
      orbCore.position.y = 0.016 * Math.cos(t * 0.004);
      orbCore.rotation.y = t * 0.0025;
      sigil.material = paint(-c);
      sigil2.material = paint(-c2);
      runes.forEach((r, i) => {
        const a = t * 0.0015 + (i * Math.PI) / 4;
        r.position.set(
          Math.sin(a) * 0.123,
          -0.056 + 0.024 * Math.cos(a),
          0.12 * Math.cos(a),
        );
        r.rotation.z = a;
        r.material = paint(-(i % 2 ? c2 : 0xfff8bf));
      });
    },
  };
}

type Motion = (u: number, o: T.Object3D) => void;
const pos = (p: Point, h: number) => new V(p.x, floorHeight(p.x, p.z) + h, p.z);
export function makeMagic(scene: T.Scene, rig: ReturnType<typeof staffRig>) {
  const pending: {
    start: number;
    duration: number;
    animate: Motion;
    object: T.Object3D;
  }[] = [];
  const sparks = new T.InstancedMesh(gem, new T.MeshBasicMaterial(), 440);
  sparks.frustumCulled = false;
  sparks.count = 0;
  scene.add(sparks);
  const dust: {
    origin: T.Vector3;
    velocity: T.Vector3;
    start: number;
    life: number;
    color: T.Color;
    size: number;
    gravity: number;
  }[] = [];
  const dummy = new T.Object3D();
  const free: T.Sprite[] = [];
  const pulse = (
    obj: T.Object3D,
    start: number,
    duration: number,
    animate: Motion,
  ) => {
    if (pending.length >= 110) {
      if (obj instanceof T.Sprite) {
        obj.removeFromParent();
        free.push(obj);
      }
      return;
    }
    obj.visible = false;
    scene.add(obj);
    pending.push({ object: obj, start, duration, animate });
  };
  function sparkle(
    origin: T.Vector3,
    c: number,
    t: number,
    v: T.Vector3,
    size: number,
    life: number,
    g = 0,
  ) {
    if (dust.length < 440)
      dust.push({
        origin: origin.clone(),
        velocity: v,
        start: t,
        life,
        color: new T.Color(c),
        size,
        gravity: g,
      });
  }
  function bloom(
    p: T.Vector3,
    c: number,
    size: number,
    t: number,
    life: number,
  ) {
    const s = free.pop() ?? glow(scene, 1, c);
    s.position.copy(p);
    s.material.color.setHex(c);
    pulse(s, t, life, (u) => {
      s.material.opacity = 1 - u;
      s.scale.setScalar(size * (0.6 + u));
    });
  }
  function wave(
    p: T.Vector3,
    c: number,
    r: number,
    t: number,
    vertical = false,
  ) {
    const m = new T.Mesh(ring, paint(-c));
    m.position.copy(p);
    if (!vertical) m.rotation.x = -Math.PI / 2;
    pulse(m, t, 460, (u, o) => {
      const size = r * (1 - (1 - u) ** 3);
      o.scale.set(size, size, 1 - u);
    });
  }
  function arc(a: T.Vector3, b: T.Vector3, c: number, t: number) {
    let prev = a;
    for (let i = 1; i <= 8; i++) {
      const next = a.clone().lerp(b, i / 8);
      if (i < 8)
        next.add(
          new V(
            Math.random() - 0.5,
            Math.random() - 0.5,
            Math.random() - 0.5,
          ).multiplyScalar(0.54),
        );
      const beam = new T.Mesh(cube, paint(-(i % 2 ? c : 0xfdf3ff)));
      beam.position.lerpVectors(prev, next, 0.5);
      beam.lookAt(next);
      const len = prev.distanceTo(next);
      pulse(beam, t, 175, (u) =>
        beam.scale.set(0.054 * (1 - u), 0.054 * (1 - u), len + 0.025),
      );
      prev = next;
    }
  }
  function flash(f: Flash, me: string, now: number) {
    const mine = f.caster === me;
    const c = f.color,
      c2 = colors[f.secondary ?? -1] ?? 0xffe576;
    const h = targetHeight(f.monster ?? 0);
    const to = pos(f.to, h),
      base = pos(f.to, 0.097);
    if (f.kind === "defeat") {
      const size = f.monster === 3 ? 2.3 : 1;
      const seal = new T.Mesh(sealPlane, sealMaterial);
      seal.position.copy(base);
      seal.rotation.x = -Math.PI / 2;
      pulse(seal, now + 105, 810, (u, o) => {
        o.scale.setScalar(3.4 * size * Math.min(1, u * 5, (1 - u) * 3));
        o.rotation.z = u * 1.67;
      });
      bloom(to, 0xffd375, 3 * size, now + 115, 570);
      wave(base, 0xffe08a, 1.68 * size, now + 135);
      for (let i = 0; i < 34 * size; i++) {
        const a = i * 2.4,
          v = 0.3 + Math.random() * 1.42;
        sparkle(
          to,
          [c, 0xffdb66, 0xfffadd, 0xa5fffa][i % 4]!,
          now + 120,
          new V(
            v * Math.sin(a),
            Math.random() * 3 + 0.6,
            v * Math.cos(a),
          ).multiplyScalar(size),
          (0.042 + Math.random() * 0.092) * size,
          500 + Math.random() * 490,
          i % 3 ? 3 * size : 0,
        );
      }
      for (let i = 0; i < 5; i++) {
        const pos = to
          .clone()
          .add(new V(Math.sin(i * 1.25) * 0.64, 0, Math.cos(i * 1.25) * 0.64));
        const soul = new T.Mesh(gem, paint(-0xffe36c));
        pulse(soul, now + 170 + i * 37, 745, (u) => {
          soul.position.copy(pos).lerp(to, u);
          soul.position.y += u * size * 2.4;
          soul.rotation.y = u * 10;
          soul.scale.setScalar(0.12 * (1 - u));
        });
      }
      return;
    }
    if (f.area) {
      wave(base, c, f.area, now + 70);
      wave(base, c2, f.area * 0.89, now + 115);
      return;
    }
    if (f.kind === "strike") {
      bloom(pos(f.to, 1.1), c, 0.93, now, 220);
      return;
    }
    const from = mine ? rig.origin() : pos(f.from, 1.35);
    if (mine) rig.kick(now);
    const instant = f.element === 4 || f.form === 3;
    const travel = instant ? 0 : 165;
    if (instant) arc(from, to, c, now);
    else {
      const ball = new T.Mesh(rock, paint(-c));
      pulse(ball, now, travel, (u) => {
        ball.position.lerpVectors(from, to, u);
        ball.scale.setScalar(0.062 + 0.105 * u);
        ball.rotation.y = u * 11;
      });
      const streak = new T.Mesh(gem, paint(-0xfff6bf));
      streak.position.copy(from);
      streak.lookAt(to);
      const length = Math.min(from.distanceTo(to) * 0.21, 1.32);
      pulse(streak, now, travel + 65, (u) => {
        const front = Math.min(1, u * 1.4),
          tail = Math.max(0, (u - 0.285) * 1.4);
        streak.position.lerpVectors(from, to, (front + tail) / 2);
        streak.scale.set(0.023, 0.023, length * Math.sin(u * Math.PI));
      });
      for (let i = 0; i < 15; i++) {
        const u = i / 15,
          pt = from.clone().lerp(to, u);
        const shift = new V(
          Math.cos(i) * 0.16,
          f.element === 0 ? 0.49 : Math.sin(i) * 0.21,
          Math.sin(i) * 0.11,
        );
        sparkle(
          pt,
          i % 3 ? c : c2,
          now + u * travel,
          shift,
          0.042 + 0.045 * u,
          200 + u * 135,
        );
        if (i % 3 === 0) bloom(pt, c, 0.4 + u * 0.5, now + u * travel, 175);
      }
    }
    const impact = now + travel;
    bloom(to, c, 2.1, impact, 325);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4;
      sparkle(
        to,
        i % 4 ? c : c2,
        impact,
        new V(
          Math.sin(a),
          0.6 + Math.random() * 1.5,
          Math.cos(a),
        ).multiplyScalar(0.82),
        f.element === 5 ? 0.11 : 0.066,
        280 + Math.random() * 280,
        f.element === 0 ? 0 : 1.6,
      );
    }
    if (f.element === 2 || f.element === 1)
      for (let i = 0; i < 3; i++)
        wave(
          base.clone().add(new V(0, i * 0.31, 0)),
          i === 1 ? c2 : c,
          1.36 - i * 0.21,
          impact + i * 36,
        );
    if (f.element === 3 || f.element === 5)
      for (let i = 0; i < 6; i++) {
        const spike = new T.Mesh(f.element === 3 ? rock : gem, paint(c));
        spike.position
          .copy(base)
          .add(new V(Math.cos(i * 1.05) * 0.61, 0, Math.sin(i * 1.05) * 0.61));
        spike.rotation.z = -Math.cos(i * 1.05) * 0.4;
        pulse(spike, impact + i * 15, 490, (u) => {
          const y = Math.sin(u * Math.PI);
          spike.scale.set(0.18 * y, y * 1.28, 0.2 * y);
        });
      }
  }
  function update(t: number, active: boolean) {
    for (let i = pending.length - 1; i >= 0; i--) {
      const { object, start, duration, animate } = pending[i]!,
        u = (t - start) / duration;
      if (u >= 1 || !active) {
        scene.remove(object);
        if (object instanceof T.Sprite) free.push(object);
        pending.splice(i, 1);
      } else if (u >= 0) {
        object.visible = true;
        animate(u, object);
      }
    }
    if (!active) dust.length = 0;
    let n = 0;
    for (let i = dust.length - 1; i >= 0; i--) {
      const s = dust[i]!,
        u = (t - s.start) / s.life;
      if (u > 1) {
        dust.splice(i, 1);
        continue;
      }
      if (u < 0) continue;
      dummy.position.copy(s.origin).addScaledVector(s.velocity, u);
      dummy.position.y -= u * u * s.gravity;
      const r = s.size * (1 - u);
      dummy.scale.set(r, r * 1.94, r);
      dummy.rotation.set(i + u * 3, i * 3, u * 5);
      dummy.updateMatrix();
      sparks.setMatrixAt(n, dummy.matrix);
      sparks.setColorAt(n++, s.color);
    }
    sparks.count = n;
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  }
  return { flash, update };
}
