import * as T from "three";
import {
  WINDUP,
  colors,
  EYE,
  focus,
  floorHeight,
  spell,
  targetHeight,
  type World,
  type Hero,
  type Flash,
} from "@elemental-forge/shared";
import { forest } from "./forest";
import { staffRig, makeMagic, allySeal } from "./magic";
import { beast, wizard } from "./models";
import { part, paint, disc, cube, ring } from "./shapes";
import { look, sight } from "./look";

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "low-power",
    alpha: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(69, 1, 0.034, 145);
  scene.add(camera);
  camera.rotation.order = "YXZ";
  const landscape = forest(scene, renderer);
  const portrait = wizard();
  portrait.scale.setScalar(1.26);
  scene.add(portrait);
  // Render the held items on a cleared depth buffer. They never clip into scenery.
  const overlay = new T.Scene(),
    handsCamera = new T.PerspectiveCamera(69, 1, 0.015, 4);
  overlay.add(handsCamera, new T.HemisphereLight(0xfff5ec, 0xaaa5e4, 1.9));
  const key = new T.DirectionalLight(0xfff5cf, 2.16);
  key.position.set(-2, 4, 1);
  overlay.add(key);
  const rig = staffRig(handsCamera);
  const magic = makeMagic(scene, {
    ...rig,
    origin: () => rig.origin().applyMatrix4(camera.matrixWorld),
  });
  const units = new Map<
    string,
    {
      model: T.Group;
      bar: T.Mesh;
      alert: T.Mesh;
      hit: number;
      seal?: T.Mesh;
      defeat?: number;
    }
  >();
  const pending: Flash[] = [];
  const numbers: { p: T.Vector3; label: HTMLElement; t: number }[] = [];
  const reticle = document.getElementById("reticle")!,
    hurt = document.getElementById("hurt")!;
  const radar = document.getElementById("radar")!;
  const dots = Array.from({ length: 12 }, () =>
    radar.appendChild(document.createElement("i")),
  );
  const warningMat = new T.MeshBasicMaterial({
    color: 0xff3619,
    transparent: true,
    opacity: 0.47,
    depthWrite: false,
  });
  let effectTime = 0,
    previousHp = 0,
    last = -100,
    active = false,
    walk = 0,
    sway = 0;
  const idle = new T.Vector3();
  function resize() {
    const ratio = Math.min(1, 1420 / innerWidth, 900 / innerHeight);
    renderer.setSize(
      Math.floor(innerWidth * ratio),
      Math.floor(innerHeight * ratio),
      false,
    );
    handsCamera.aspect = camera.aspect = innerWidth / innerHeight;
    camera.fov = innerWidth < innerHeight ? 80 : 69;
    camera.updateProjectionMatrix();
    handsCamera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  renderer.autoClear = false;
  function draw(time: number, w?: World, me?: Hero) {
    if (time - last < 31) return;
    const delta = Math.min(100, time - last);
    last = time;
    // Preserve visible windup and impact frames when rendering falls behind.
    effectTime += delta;
    const desired =
      (innerWidth < innerHeight ? 80 : 69) * (me && sight.zoom ? 0.65 : 1);
    if (Math.abs(camera.fov - desired) > 0.02) {
      camera.fov += (desired - camera.fov) * (1 - Math.exp(-delta / 68));
      camera.updateProjectionMatrix();
    }
    portrait.visible = !me;
    if (!me) {
      camera.position.set(0, 1.57, 2.8);
      camera.rotation.set(-0.016, 0, 0);
      const x = Math.min(4, camera.aspect * 1.39);
      portrait.position.set(x, floorHeight(x, -1.2), -1.2);
      portrait.rotation.y = 3.08 + Math.sin(time * 0.0009) * 0.16;
      previousHp = 0;
    } else {
      const height = floorHeight(me.x, me.z) + EYE;
      const speed = active
        ? Math.min(
            1,
            Math.hypot(me.x - camera.position.x, me.z - camera.position.z) * 4,
          )
        : 0;
      sway += (speed - sway) * 0.27;
      walk += delta * 0.012 * sway;
      idle.set(me.x, height + Math.sin(walk) * 0.035 * sway, me.z);
      camera.position.lerp(idle, active ? 1 - Math.exp(-delta / 51) : 1);
      camera.rotation.set(look.pitch, -look.yaw, 0);
      if (me.hp < previousHp)
        hurt.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 320 });
      previousHp = me.hp;
      const recipe = me.book[me.slot]!;
      rig.update(
        effectTime,
        recipe[0],
        recipe[1],
        sway,
        me.hp > 0,
        me.channel ? 1 - (me.channel - 1) / WINDUP : 0,
        sight.zoom,
      );
      if (w) {
        const target = focus(me, w.enemies, look, spell(recipe).range);
        reticle.classList.toggle("locked", !!target);
        const c = Math.cos(look.yaw),
          s = Math.sin(look.yaw);
        radar.hidden = w.phase !== "hunt";
        dots.forEach((d, i) => {
          const enemy = w.enemies[i];
          d.hidden = !enemy;
          if (!enemy) return;
          const x = enemy.x - me.x,
            z = enemy.z - me.z,
            k = 31 / Math.max(14, Math.hypot(x, z));
          d.style.transform =
            "translate(" +
            (x * c + z * s) * k +
            "px," +
            (z * c - x * s) * k +
            "px)";
          d.className =
            enemy.kind === 3 ? "boss" : target === enemy ? "target" : "";
        });
      }
    }
    active = !!me;
    camera.updateMatrixWorld();
    handsCamera.updateMatrixWorld();
    landscape(time, camera);
    for (const f of pending.splice(0)) {
      if (!me) continue;
      magic.flash(f, me.id, effectTime);
      if (f.kind === "defeat" && f.victim) {
        const fallen = units.get(f.victim);
        if (fallen) fallen.defeat = effectTime;
      }
      if (f.damage && f.victim) {
        const unit = units.get(f.victim);
        if (unit)
          unit.hit = effectTime + (f.element === 4 || f.form === 3 ? 95 : 214);
        if (numbers.length < 22) {
          const label = document.createElement("strong");
          label.className = "damage";
          label.textContent = "−" + f.damage;
          document.getElementById("hud")!.append(label);
          numbers.push({
            p: new T.Vector3(
              f.to.x,
              floorHeight(f.to.x, f.to.z) + targetHeight(f.monster ?? 0) + 0.48,
              f.to.z,
            ),
            label,
            t: effectTime + (f.element === 4 || f.form === 3 ? 100 : 265),
          });
        }
      }
    }
    for (let i = numbers.length - 1; i >= 0; i--) {
      const { p, label, t } = numbers[i]!,
        u = (effectTime - t) / 690;
      if (u > 1 || !me) {
        label.remove();
        numbers.splice(i, 1);
        continue;
      }
      const q = p.clone().project(camera);
      label.hidden = q.z > 1 || q.z < 0 || u < 0 || Math.abs(q.x) > 1;
      label.style.left = (q.x + 1) * 50 + "%";
      label.style.top = (1 - q.y) * 50 + "%";
      label.style.transform = "translate(-50%," + -u * 64 + "px)";
      label.style.opacity = String(Math.min(1, 2.3 - u * 2.3));
    }
    const seen = new Set<string>();
    for (const u of w ? [...w.players, ...w.enemies] : []) {
      if (u === me) continue;
      const enemy = "kind" in u,
        boss = enemy && u.kind === 3;
      seen.add(u.id);
      let a = units.get(u.id);
      if (!a) {
        const model = enemy ? beast(u.kind) : wizard();
        model.position.set(u.x, 0, u.z);
        scene.add(model);
        const bar = part(
          scene,
          cube,
          enemy ? -0xff5252 : -0x49fff2,
          0,
          0,
          0,
          1,
        );
        const alert = new T.Mesh(disc, warningMat);
        alert.scale.set(3.5, 0.02, 3.5);
        const edge = part(alert, ring, -0xff3814, 0, 1, 0, 1, 1, 1);
        edge.rotation.x = -Math.PI / 2;
        scene.add(alert);
        a = { model, bar, alert, hit: -1000 };
        if (!enemy) {
          a.seal = allySeal();
          model.add(a.seal);
        }
        units.set(u.id, a);
      }
      const { model, bar, alert } = a;
      const hit =
        effectTime < a.hit ? 0 : Math.max(0, 1 - (effectTime - a.hit) / 216);
      const beat = time * 0.009 + u.id.charCodeAt(1);
      const dist = Math.hypot(u.x - model.position.x, u.z - model.position.z);
      if (!enemy && dist > 0.045)
        model.rotation.y = Math.atan2(
          u.x - model.position.x,
          u.z - model.position.z,
        );
      model.position.x += (u.x - model.position.x) * 0.6;
      model.position.z += (u.z - model.position.z) * 0.6;
      model.position.y =
        floorHeight(u.x, u.z) +
        0.052 +
        (enemy && u.kind === 1 ? 0.46 + Math.sin(beat) * 0.16 : 0);
      model.visible = bar.visible =
        u.hp > 0 && (enemy || !me || Math.hypot(me.x - u.x, me.z - u.z) > 0.65);
      if (!enemy && a.seal) {
        a.seal.visible = u.channel > 0;
        a.seal.rotation.z = effectTime * 0.004;
        model.rotation.x = -0.036 * u.channel;
      }
      if (enemy && me) {
        model.rotation.y = Math.atan2(me.x - u.x, me.z - u.z);
        model.rotation.x = -hit * 0.29;
        const size = boss ? 2.15 : u.kind === 2 ? 1.24 : 1;
        model.scale.set(
          size * (1 + hit * 0.18),
          size * (1 + 0.045 * Math.sin(beat) - 0.2 * hit),
          size,
        );
        model.getObjectByName("footA")!.position.z =
          0.14 + 0.105 * Math.sin(beat);
        model.getObjectByName("footB")!.position.z =
          0.14 - 0.105 * Math.sin(beat);
      } else if (!enemy)
        (model.getObjectByName("focus") as T.Mesh).material = paint(
          -colors[u.book[u.slot]![0]]!,
        );
      bar.scale.set(((boss ? 2.55 : 1.08) * u.hp) / u.max, 0.062, 0.03);
      bar.position.copy(model.position);
      bar.position.y += boss ? 3.9 : enemy ? (u.kind === 2 ? 2.11 : 1.79) : 3;
      bar.quaternion.copy(camera.quaternion);
      alert.visible = enemy && u.warning > 0;
      if (enemy) alert.position.set(u.aim.x, 0.079, u.aim.z);
    }
    for (const [id, a] of units)
      if (!seen.has(id)) {
        if (me && a.defeat !== undefined && effectTime - a.defeat < 340) {
          a.bar.visible = a.alert.visible = false;
          const k = Math.max(0, (effectTime - a.defeat - 190) / 150);
          a.model.scale.multiplyScalar(1 - k * 0.72);
          a.model.rotation.x = -k * 0.9;
          continue;
        }
        scene.remove(a.model, a.bar, a.alert);
        units.delete(id);
      }
    warningMat.opacity = 0.32 + 0.16 * Math.sin(time * 0.015);
    magic.update(effectTime, !!me);
    renderer.clear();
    renderer.render(scene, camera);
    if (me) {
      renderer.clearDepth();
      renderer.render(overlay, handsCamera);
    }
  }
  return {
    draw,
    flash: (f: Flash) => {
      if (pending.length < 128) pending.push(f);
    },
  };
}
