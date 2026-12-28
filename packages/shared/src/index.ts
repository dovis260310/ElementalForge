export const PROTOCOL_VERSION = 4,
  ROOM_NAME = "forge",
  MAX_PLAYERS = 4,
  RADIUS = 13,
  STEP = 50;
export function healthStatus() {
  return {
    status: "ok",
    protocolVersion: PROTOCOL_VERSION,
    maxPlayers: MAX_PLAYERS,
  };
}
export const elements = ["Lửa", "Nước", "Gió", "Đất", "Sét", "Băng"];
export const colors = [
  0xff6830, 0x36dafa, 0x91ff99, 0xffb357, 0xd690ff, 0x93bcff,
];
export const materials = [
  "Thạch anh",
  "Cánh ve",
  "Mật ong",
  "Rễ cổ thụ",
  "Vảy rồng",
  "Nanh sói",
  "Lá bạc",
  "Lông quạ",
  "Ngọc biển",
  "Bụi sao",
];
export const forms = ["Tên", "Bộc phá", "Làn sóng", "Liên kích"],
  traits = ["Cân bằng", "Cường lực", "Tiết kiệm"];
export const effects = [
  "thiêu đốt",
  "hồi máu",
  "đẩy lùi",
  "tạo giáp",
  "thêm sát thương",
  "làm chậm",
];
export const monsters = ["Mầm độc", "Dơi tím", "Thạch vệ", "Chúa sơn lâm"];
export type Recipe = [number, number, number, number, number];
export const starter: Recipe = [0, 5, 0, 0, 0];
export function valid(v: unknown): v is Recipe {
  return (
    Array.isArray(v) &&
    v.length === 5 &&
    [6, 6, 10, 4, 3].every(
      (n, i) => Number.isInteger(v[i]) && v[i] >= 0 && v[i] < n,
    )
  );
}
export function spell([a, b, m, f, t]: Recipe) {
  const power = [1, 1.45, 0.78][t]!;
  return {
    name: forms[f] + " " + elements[a] + " · " + elements[b],
    damage: Math.round(
      (19 +
        m * 1.6 +
        (a === b ? 6 : 0) +
        (a === 4 ? 6 : 0) +
        (b === 4 ? 3 : 0)) *
        power *
        [1, 0.86, 0.81, 0.72][f]!,
    ),
    mana: Math.round(([8, 15, 12, 13][f]! + (m % 3)) * [1, 1.5, 0.55][t]!),
    cooldown: [9, 18, 14, 12][f]! - (m % 2),
    range: [11, 9, 6, 10][f]! + (m % 3),
  };
}
export type Point = { x: number; z: number };
export type Actor = Point & { id: string; hp: number; max: number };
export type Hero = Actor & {
  name: string;
  mana: number;
  shield: number;
  level: number;
  xp: number;
  bag: number[];
  book: Recipe[];
  slot: number;
  channel: number;
  cd: number;
};
export type Enemy = Actor & {
  kind: number;
  cd: number;
  slow: number;
  burn: number;
  warning: number;
  aim: Point;
};
export type Flash = {
  from: Point;
  to: Point;
  color: number;
  area: number;
  kind: "cast" | "strike" | "defeat";
  caster?: string;
  victim?: string;
  element?: number;
  secondary?: number;
  form?: number;
  monster?: number;
  damage?: number;
  height?: number;
};
export type Aim = { yaw: number; pitch: number; assist: boolean };
export const WINDUP = 5;
export const BOSS_RADIUS = 3.5, BOSS_WINDUP = 28;
// The playable meadow is level. Hills and waterfalls sit outside the arena.
export function floorHeight(_x: number, _z: number) {
  return 0;
}
export function targetHeight(kind: number) {
  return [0.73, 1.25, 0.95, 1.83][kind] ?? 1;
}
export const EYE = 1.54;
export const palms = [
  [-9, -6.5, 4.7],
  [10, -7, 4.5],
  [-8, 3, 5.1],
  [8, 4, 6.4],
  [5, 9, 4.2],
  [-4, 10, 4.1],
] as const;
function avoidTrunks(p: Point) {
  for (const [x, z, h] of palms) {
    const dx = p.x - x,
      dz = p.z - z,
      r = h * 0.046 + 0.24;
    if (dx * dx + dz * dz >= r * r) continue;
    const a = Math.atan2(dz, dx);
    p.x = x + Math.cos(a) * r;
    p.z = z + Math.sin(a) * r;
  }
}
// Intersect the view ray with the ground and the nearest monster hit volume.
export function trace(p: Point, enemies: Enemy[], aim: Aim, range: number) {
  const cos = Math.cos(aim.pitch),
    dx = cos * Math.sin(aim.yaw),
    dz = -cos * Math.cos(aim.yaw),
    dy = Math.sin(aim.pitch);
  const eye = EYE + floorHeight(p.x, p.z);
  let t = dy < 0 ? Math.min(range, (eye - 0.06) / -dy) : range;
  let victim: Enemy | undefined;
  for (const e of enemies) {
    if (e.hp <= 0 || distance(e, p) > range) continue;
    const x = e.x - p.x,
      y = targetHeight(e.kind) + floorHeight(e.x, e.z) - eye,
      z = e.z - p.z;
    const projection = x * dx + y * dy + z * dz;
    if (projection <= 0) continue;
    const radius = [0.77, 0.72, 0.94, 1.62][e.kind] ?? 0.77;
    const square =
      radius * radius - (x * x + y * y + z * z - projection * projection);
    if (square < 0) continue;
    const entry = Math.max(0.01, projection - Math.sqrt(square));
    if (entry < t) {
      t = entry;
      victim = e;
    }
  }
  return {
    victim,
    to: { x: p.x + t * dx, z: p.z + t * dz },
    height: eye + t * dy,
  };
}
export function focus(p: Point, enemies: Enemy[], aim: Aim, range: number) {
  return trace(p, enemies, aim, range).victim;
}
export type World = {
  players: Hero[];
  enemies: Enemy[];
  wave: number;
  phase: "camp" | "hunt" | "won" | "lost";
  kills: number;
};
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export const point = ({ x, z }: Point) => ({ x, z });
export function move(p: Point, x: number, z: number, speed: number) {
  const d = Math.max(1, Math.hypot(x, z));
  p.x += (x / d) * speed;
  p.z += (z / d) * speed;
  const scale = Math.max(1, Math.hypot(p.x, p.z) / RADIUS);
  p.x /= scale;
  p.z /= scale;
}
export function hero(id: string, name: unknown): Hero {
  return {
    id,
    name:
      typeof name === "string" && name.trim()
        ? name.trim().slice(0, 16)
        : "Lữ khách",
    x: 0,
    z: 0,
    hp: 100,
    max: 100,
    mana: 100,
    level: 1,
    xp: 0,
    shield: 0,
    bag: [3, 2, 1, 1, 0, 0, 0, 0, 0, 0],
    book: [[...starter]],
    slot: 0,
    channel: 0,
    cd: 0,
  };
}
export class Game {
  world: World = { players: [], enemies: [], wave: 0, phase: "camp", kills: 0 };
  inputs = new Map<string, Point & { cast: boolean; ttl: number; aim?: Aim }>();
  flashes: Flash[] = [];
  private serial = 0;
  private lastHit = new Map<string, number>();
  add(id: string, name: unknown) {
    const w = this.world;
    if (w.players.length >= MAX_PLAYERS || w.players.some((p) => p.id === id))
      return;
    const p = hero(id, name);
    p.x = w.players.length * 1.4;
    w.players.push(p);
    return p;
  }
  remove(id: string) {
    this.inputs.delete(id);
    this.world.players = this.world.players.filter((p) => p.id !== id);
  }
  command(id: string, data: unknown) {
    const w = this.world,
      p = w.players.find((p) => p.id === id);
    if (!p || !Array.isArray(data)) return;
    const [cmd, a, b, c, yaw, pitch, assist] = data;
    if (
      cmd === "input" &&
      Number.isFinite(a) &&
      Number.isFinite(b) &&
      Math.abs(a) <= 1 &&
      Math.abs(b) <= 1 &&
      typeof c === "boolean"
    ) {
      if (
        data.length !== 4 &&
        (data.length !== 7 ||
          !Number.isFinite(yaw) ||
          Math.abs(yaw) > Math.PI ||
          !Number.isFinite(pitch) ||
          Math.abs(pitch) > 1.5 ||
          typeof assist !== "boolean")
      )
        return;
      this.inputs.set(id, {
        x: a,
        z: b,
        cast: c,
        ttl: 8,
        aim: data.length === 4 ? undefined : { yaw, pitch, assist },
      });
      return;
    }
    if (
      cmd === "reset" &&
      w.players[0] === p &&
      (w.phase === "won" || w.phase === "lost")
    ) {
      w.players.forEach((h, i) =>
        Object.assign(h, hero(h.id, h.name), { x: i * 1.4 }),
      );
      this.inputs.clear();
      this.lastHit.clear();
      w.wave = w.kills = 0;
      w.enemies = [];
      w.phase = "camp";
      return;
    }
    if (cmd === "start" && w.phase === "camp" && p === w.players[0]) {
      for (const hero of w.players) {
        hero.channel = 0;
        hero.cd = 0;
        hero.mana = 100;
      }
      this.spawn();
      return;
    }
    if (p.channel && (cmd === "equip" || cmd === "craft")) p.channel = 0;
    if (cmd === "equip" && Number.isInteger(a) && p.book[a]) p.slot = a;
    if (cmd === "craft" && valid(a) && p.hp > 0 && w.phase === "camp") {
      const known = p.book.findIndex((r) => r.join() === a.join());
      if (known >= 0) {
        p.slot = known;
        return;
      }
      if (!p.bag[a[2]]) return;
      p.bag[a[2]]!--;
      p.slot = p.book.push([...a]) - 1;
    }
  }
  private spawn() {
    const w = this.world;
    w.phase = "hunt";
    w.wave++;
    const count = w.wave === 5 ? 3 : w.wave + 2 + w.players.length;
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count + Math.PI + (w.wave - 1) * 0.37;
      const kind = w.wave === 5 && i === 0 ? 3 : i % Math.min(w.wave, 3);
      const max = Math.round(
        (kind === 3 ? 550 : [33, 24, 62][kind]! + w.wave * 7) *
          (1 + (w.players.length - 1) * 0.45),
      );
      w.enemies.push({
        kind,
        id: "e" + ++this.serial,
        x: 12 * Math.sin(angle),
        z: 12 * Math.cos(angle),
        hp: max,
        max,
        cd: 12,
        slow: 0,
        burn: 0,
        warning: 0,
        aim: { x: 0, z: 0 },
      });
    }
  }
  private cast(p: Hero, aim?: Aim) {
    const r = p.book[p.slot]!,
      s = spell(r),
      f = r[3];
    if (p.cd || p.mana < s.mana) return;
    const near = this.world.enemies
      .filter((e) => e.hp > 0 && distance(e, p) <= s.range)
      .sort((a, b) => distance(a, p) - distance(b, p));
    const manual = aim && !aim.assist;
    const shot = aim && trace(p, near, aim, s.range);
    const first = shot?.victim ?? (!manual ? near[0] : undefined);
    if (!manual && !first) return;
    const to = first ? point(first) : shot!.to;
    const height = first ? targetHeight(first.kind) : shot!.height;
    const targets =
      f === 2
        ? near
        : f === 1
          ? this.world.enemies.filter(
              (e) =>
                e.hp > 0 &&
                Math.hypot(
                  e.x - to.x,
                  e.z - to.z,
                  targetHeight(e.kind) - height,
                ) < 3.6,
            )
          : !first
            ? []
            : f === 3
              ? [first, ...near.filter((e) => e !== first).slice(0, 2)]
              : [first];
    p.mana -= s.mana;
    p.cd = manual ? Math.max(3, s.cooldown - WINDUP) : s.cooldown;
    const color = colors[r[0]]!;
    const fx = {
      kind: "cast" as const,
      caster: p.id,
      element: r[0],
      secondary: r[1],
      form: f,
    };
    if (f === 1 || f === 2 || !first)
      this.flashes.push({
        ...fx,
        from: point(p),
        to: f === 2 ? point(p) : to,
        height: f === 2 ? 0.1 : height,
        color,
        area: f === 2 ? s.range : f === 1 ? 3.6 : 0,
      });
    for (const e of targets) {
      const damage = s.damage + 3 * (p.level - 1);
      this.flashes.push({
        ...fx,
        from: point(p),
        to: point(e),
        color,
        area: 0,
        monster: e.kind,
        victim: e.id,
        damage: Math.min(damage, e.hp),
      });
      e.hp -= damage;
      this.lastHit.set(e.id, color);
      for (const [i, el] of r.slice(0, 2).entries()) {
        const strength = i ? 1 : 2;
        if (el === 0) e.burn = 10 * strength;
        if (el === 2) move(e, e.x - p.x, e.z - p.z, 0.6 * strength);
        if (el === 5) e.slow = 15 * strength;
      }
    }
    for (const [i, el] of r.slice(0, 2).entries()) {
      if (el === 1) p.hp = Math.min(p.max, p.hp + (i ? 2 : 4));
      if (el === 3) p.shield = Math.min(25, p.shield + (i ? 3 : 6));
    }
  }
  private hurt(p: Hero, n: number) {
    const absorbed = Math.min(n, p.shield);
    p.shield -= absorbed;
    p.hp = Math.max(0, p.hp - n + absorbed);
  }
  tick() {
    const w = this.world;
    if (!w.players.length || w.phase === "won" || w.phase === "lost") return;
    for (const p of w.players) {
      if (!p.hp) continue;
      const input = this.inputs.get(p.id);
      p.cd = Math.max(0, p.cd - 1);
      p.mana = Math.min(100, p.mana + 0.72);
      if (input && input.ttl-- > 0) {
        move(p, input.x, input.z, 0.245);
        avoidTrunks(p);
        if (p.channel) {
          if (!input.aim) p.channel = 0;
          else if (--p.channel === 0)
            this.cast(p, { ...input.aim, assist: false });
        } else if (input.cast) {
          if (input.aim && !input.aim.assist) {
            if (!p.cd && p.mana >= spell(p.book[p.slot]!).mana)
              p.channel = WINDUP;
          } else this.cast(p, input.aim);
        }
      } else p.channel = 0;
    }
    if (w.phase !== "hunt") return;
    for (const e of w.enemies) {
      if (e.burn > 0 && --e.burn % 5 === 0) e.hp -= 2;
      if (e.hp <= 0) {
        w.kills++;
        this.flashes.push({
          kind: "defeat",
          from: point(e),
          to: point(e),
          victim: e.id,
          monster: e.kind,
          area: 0,
          color: this.lastHit.get(e.id) ?? 0xffd673,
        });
        this.lastHit.delete(e.id);
        for (const p of w.players) {
          const item = (w.kills + 2) % materials.length;
          p.bag[item]!++;
          p.xp += 25;
          if (p.xp >= 100) {
            p.xp -= 100;
            p.level++;
            p.max += 15;
            if (p.hp) p.hp += 15;
          }
        }
        continue;
      }
      const target = w.players
        .filter((p) => p.hp > 0)
        .sort((a, b) => distance(a, e) - distance(b, e))[0];
      if (!target) continue;
      if (e.warning) {
        if (--e.warning === 0) {
          for (const p of w.players)
            if (distance(p, e.aim) < BOSS_RADIUS) this.hurt(p, 32);
          this.flashes.push({
            kind: "strike",
            from: point(e),
            to: e.aim,
            color: 0xff401c,
            area: BOSS_RADIUS,
          });
          e.cd = 35;
        }
        continue;
      }
      if (e.cd > 0) e.cd--;
      const d = distance(e, target),
        range = [1.58, 1.55, 1.86, 5][e.kind]!;
      if (d > range)
        move(
          e,
          target.x - e.x,
          target.z - e.z,
          [0.091, 0.15, 0.065, 0.105][e.kind]! * (e.slow > 0 ? 0.38 : 1),
        );
      else if (!e.cd) {
        if (e.kind === 3) {
          e.aim = point(target);
          e.warning = BOSS_WINDUP;
        } else {
          this.hurt(target, [8, 5, 15][e.kind]!);
          e.cd = [25, 17, 35][e.kind]!;
          this.flashes.push({
            kind: "strike",
            from: point(e),
            to: point(target),
            color: 0xff6347,
            area: 0,
          });
        }
      }
      if (e.slow > 0) e.slow--;
    }
    w.enemies = w.enemies.filter((e) => e.hp > 0);
    if (!w.players.some((p) => p.hp > 0)) w.phase = "lost";
    else if (!w.enemies.length) {
      w.phase = w.wave === 5 ? "won" : "camp";
      for (const p of w.players) {
        p.hp = p.max;
        p.mana = 100;
        p.cd = 0;
        p.channel = 0;
      }
    }
  }
}
