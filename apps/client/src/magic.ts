import * as T from "three";
import {
  colors,
  floorHeight,
  targetHeight,
  type Flash,
  type Point,
} from "@elemental-forge/shared";
import hands from "./art/hands.webp";
import { trails } from "./trails";
import { gem, rock, ring, paint } from "./shapes";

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
  opacity: 0.59,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
});
const sealPlane = new T.PlaneGeometry();
export function allySeal() {
  const m = new T.Mesh(sealPlane, sealMaterial);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.09;
  m.scale.setScalar(2.68);
  return m;
}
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
  const art = new T.TextureLoader().load(hands);
  const uniforms = {
    art: { value: art },
    tint: { value: new T.Color() },
    energy: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `uniform sampler2D art;
      uniform vec3 tint;
      uniform float energy;
      varying vec2 coord;
      void main(){
        vec4 c=texture2D(art,coord);
        vec2 d=(coord-vec2(.715,.63))*vec2(1.78,1.);
        float mask=1.-smoothstep(.08,.125,length(d));
        float light=max(c.r-c.b,0.);
        c.rgb=mix(c.rgb,vec3(c.b)+tint*light*(1.1+energy),mask);
        gl_FragColor=c;
      }`,
  });
  const group = new T.Group();
  camera.add(group);
  function hand(right: boolean) {
    const geom = new T.PlaneGeometry(1, 1);
    const uv = geom.getAttribute("uv");
    for (let i = 0; i < uv.count; i++)
      uv.setX(i, (uv.getX(i) + Number(right)) * 0.5);
    const m = new T.Mesh(geom, material);
    group.add(m);
    return m;
  }
  const left = hand(false),
    right = hand(true);
  const aura = glow(group, 0.2, 0xffffff),
    core = glow(group, 0.08, 0xffffff);
  aura.renderOrder = core.renderOrder = 2;
  let kickTime = -1000;
  return {
    origin: () => aura.position.clone(),
    kick(now: number) {
      kickTime = now;
    },
    update(
      time: number,
      primary: number,
      secondary: number,
      sway: number,
      visible: boolean,
      charge: number,
      zoom: boolean,
    ) {
      group.visible = visible;
      const kick = Math.max(0, 1 - (time - kickTime) / 310);
      const h = 2 * Math.tan((camera.fov * Math.PI) / 360),
        w = h * camera.aspect;
      const width = Math.min(h * 0.91, w * 0.55) * (zoom ? 0.89 : 1);
      const tall = camera.aspect < 1;
      const height = width * 1.126 * (tall ? 1.48 : 1);
      const bob =
        0.009 * Math.sin(time * 0.003) + sway * 0.019 * Math.sin(time * 0.01);
      left.scale.set(width, height, 1);
      right.scale.copy(left.scale);
      left.position.set(
        -w * 0.515 + width / 2,
        -h * (tall ? 0.515 : 0.56) +
          height / 2 +
          bob +
          charge * 0.048 -
          kick * 0.034,
        -1,
      );
      right.position.set(
        w * 0.515 - width / 2,
        -h * (tall ? 0.515 : 0.555) + height / 2 - bob + kick * 0.056,
        -1,
      );
      right.rotation.z = 0.012 * Math.cos(time * 0.002) + kick * 0.064;
      uniforms.tint.value.setHex(colors[primary]!).convertLinearToSRGB();
      uniforms.energy.value = charge * 0.54 + kick * 0.33;
      aura.position.copy(left.position);
      aura.position.y -= 0.115 * height;
      aura.position.x += 0.062 * width;
      core.position.copy(aura.position);
      aura.material.color.setHex(colors[primary]!);
      core.material.color.setHex(colors[secondary]!);
      aura.scale.setScalar(height * (0.17 + charge * 0.23 + kick * 0.12));
      core.scale.setScalar(height * (0.056 + charge * 0.13));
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
  const streams = trails(scene);
  function flash(f: Flash, me: string, now: number) {
    const mine = f.caster === me;
    const c = f.color,
      c2 = colors[f.secondary ?? -1] ?? 0xffe576;
    const h = f.height ?? targetHeight(f.monster ?? 0);
    const to = pos(f.to, h),
      base = pos(f.to, f.height !== undefined && h > 1.8 ? h : 0.097);
    if (f.kind === "defeat") {
      const size = f.monster === 3 ? 2.3 : 1;
      const seal = new T.Mesh(sealPlane, sealMaterial);
      seal.position.copy(base);
      seal.rotation.x = -Math.PI / 2;
      pulse(seal, now + 240, 810, (u, o) => {
        o.scale.setScalar(3.4 * size * Math.min(1, u * 5, (1 - u) * 3));
        o.rotation.z = u * 1.67;
      });
      bloom(to, 0xffd375, 3 * size, now + 252, 570);
      wave(base, 0xffe08a, 1.68 * size, now + 263);
      for (let i = 0; i < 34 * size; i++) {
        const a = i * 2.4,
          v = 0.3 + Math.random() * 1.42;
        sparkle(
          to,
          [c, 0xffdb66, 0xfffadd, 0xa5fffa][i % 4]!,
          now + 255,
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
        pulse(soul, now + 275 + i * 37, 745, (u) => {
          soul.position.copy(pos).lerp(to, u);
          soul.position.y += u * size * 2.4;
          soul.rotation.y = u * 10;
          soul.scale.setScalar(0.12 * (1 - u));
        });
      }
      return;
    }
    if (f.kind === "strike") {
      if (f.area) wave(base, c, f.area, now);
      else bloom(pos(f.to, 1.1), c, 0.93, now, 220);
      return;
    }
    if (mine) rig.kick(now);
    if (f.area) {
      const circle = new T.Mesh(sealPlane, sealMaterial);
      circle.position.copy(base);
      circle.rotation.x = -Math.PI / 2;
      pulse(circle, now + 90, 660, (u, o) => {
        o.scale.setScalar(f.area * 2 * Math.min(1, u * 3.5, (1 - u) * 3.8));
        o.rotation.z = u * 1.4;
      });
      wave(base, c, f.area, now + 70);
      wave(base, c2, f.area * 0.89, now + 115);
      if (f.form === 2) return;
    }
    const from = mine ? rig.origin() : pos(f.from, 1.35);
    const bolt = f.element === 4 || f.form === 3;
    const travel = bolt ? 130 : 305;
    // A central core and two comet tails converge on the exact same aim point.
    if (!f.victim || (f.form !== 1 && f.form !== 2)) {
      const basis = to.clone().sub(from).normalize();
      const side = new V().crossVectors(basis, new V(0, 1, 0)).normalize();
      const rise = new V().crossVectors(side, basis);
      const amplitude = Math.min(from.distanceTo(to) * 0.136, 1.12);
      const curve = (u: number, k: number) => {
        const a = u * 6.4 + k * Math.PI;
        const r = Math.sin(u * Math.PI) * amplitude * (bolt ? 0.38 : 0.58);
        return from
          .clone()
          .lerp(to, u)
          .addScaledVector(side, Math.cos(a) * r * 0.73)
          .addScaledVector(rise, (0.64 + Math.sin(a) * 0.7) * r);
      };
      for (let k = 0; k < 2; k++) {
        const tint = k ? c2 : c;
        streams.emit((u) => curve(u, k), tint, now, travel, bolt, k ? 0.72 : 1);
        for (let j = 1; j <= 18; j++) {
          const u = j / 18,
            pt = curve(u, k),
            t = now + u * travel;
          const drift = new V(
            Math.sin(j * 1.2) * 0.18,
            0.12 + Math.random() * 0.28,
            Math.cos(j * 1.2) * 0.18,
          );
          sparkle(
            pt,
            j % 4 ? tint : 0xfffadf,
            t,
            drift,
            0.008 + 0.021 * u,
            270 + u * 105,
          );
          if (!bolt && j % 6 === 1) bloom(pt, tint, 0.22 + u * 0.42, t, 180);
        }
      }
    }
    const impact = now + travel;
    if (f.form !== 2) {
      const burst = new T.Mesh(sealPlane, sealMaterial);
      burst.position.copy(to);
      burst.lookAt(from);
      pulse(burst, impact - 40, 440, (u, o) => {
        o.scale.setScalar((0.38 + 1.45 * u) * (1 - u ** 6));
        o.rotateZ(0.035);
      });
    }
    bloom(to, c, 1.36, impact, 260);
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
    streams.update(t, active);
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
      const r = s.size * (1 - u) * 0.55;
      dummy.scale.set(r, r * 1.94, r);
      dummy.rotation.set(i + u * 3, i * 3, u * 5);
      dummy.updateMatrix();
      sparks.setMatrixAt(n, dummy.matrix);
      sparks.setColorAt(n++, s.color);
    }
    sparks.count = n;
    if (n) {
      sparks.instanceMatrix.addUpdateRange(0, n * 16);
      sparks.instanceMatrix.needsUpdate = true;
      if (sparks.instanceColor) {
        sparks.instanceColor.addUpdateRange(0, n * 3);
        sparks.instanceColor.needsUpdate = true;
      }
    }
  }
  return { flash, update };
}
