import { it, expect } from "vitest";
import {
  Game,
  spell,
  valid,
  RADIUS,
  WINDUP,
  BOSS_RADIUS,
  BOSS_WINDUP,
  starter,
} from "./index.js";
function setup() {
  const game = new Game(),
    p = game.add("one", "A")!;
  return { game, p, w: game.world };
}
it("normalizes movement, times out missing input, blocks injected state", () => {
  const { game, p } = setup();
  game.command(p.id, ["input", NaN, Infinity, true]);
  game.command(p.id, { hp: 999, level: 100 });
  game.tick();
  expect([p.x, p.z, p.hp, p.level]).toEqual([0, 0, 100, 1]);
  game.command(p.id, ["input", 1, 1, false]);
  game.tick();
  expect(Math.hypot(p.x, p.z)).toBeCloseTo(0.245);
  for (let i = 0; i < 20; i++) game.tick();
  expect(Math.hypot(p.x, p.z)).toBeCloseTo(0.245 * 8);
  for (let i = 0; i < 100; i++) {
    game.command(p.id, ["input", 1, 1, false]);
    game.tick();
  }
  expect(Math.hypot(p.x, p.z)).toBeCloseTo(RADIUS);
});
it("generates finite deterministic stats for the complete catalog", () => {
  let count = 0;
  for (let a = 0; a < 6; a++)
    for (let b = 0; b < 6; b++)
      for (let m = 0; m < 10; m++)
        for (let f = 0; f < 4; f++)
          for (let t = 0; t < 3; t++) {
            const r = [a, b, m, f, t];
            if (!valid(r)) throw Error("recipe");
            const s = spell(r);
            if (
              s.damage > 0 &&
              s.mana > 0 &&
              s.cooldown > 0 &&
              s.range > 0 &&
              JSON.stringify(s) === JSON.stringify(spell(r))
            )
              count++;
          }
  expect(count).toBe(4320);
});
it("requires inventory and spends it once per new recipe", () => {
  const { game, p } = setup();
  for (const r of [
    null,
    {},
    [-1, 0, 0, 0, 0],
    [0, 2, 9, 1, 0],
    [0, 1, 0, 4, 1],
    [0, 2, 1.1, 0, 0],
    ["1", 1, 0, 0, 0],
  ])
    game.command(p.id, ["craft", r]);
  expect(p.book).toHaveLength(1);
  for (let i = 0; i < 2; i++) game.command(p.id, ["craft", [1, 2, 1, 2, 1]]);
  expect(p.bag[1]).toBe(1);
  expect(p.book).toHaveLength(2);
  game.command(p.id, ["equip", 99]);
  expect(p.slot).toBe(1);
});
it("enforces mana and cooldown", () => {
  const { game, p, w } = setup();
  game.command(p.id, ["start"]);
  w.enemies[0]!.z = 4;
  w.enemies[0]!.x = 0;
  p.mana = 0;
  game.command(p.id, ["input", 0, 0, true]);
  game.tick();
  expect(p.cd).toBe(0);
  p.mana = 100;
  game.tick();
  expect(p.mana).toBe(100 - spell(starter).mana);
  game.tick();
  expect(p.cd).toBe(spell(starter).cooldown - 1);
});
it("transfers host control and restarts after a wipe", () => {
  const { game, w } = setup();
  game.add("two", "B");
  game.command("two", ["start"]);
  expect(w.wave).toBe(0);
  game.remove("one");
  game.command("two", ["start"]);
  for (let i = 0; i < 1000; i++) game.tick();
  expect(w.phase).toBe("lost");
  game.command("two", ["reset"]);
  expect(w.phase).toBe("camp");
  expect(w.players[0]!.hp).toBe(100);
});
it("can finish five waves including the boss through legal input", () => {
  const { game, w, p } = setup();
  game.command(p.id, ["craft", [4, 1, 1, 0, 0]]);
  for (let i = 1; i <= 5; i++) {
    game.command(p.id, ["start"]);
    expect(w.wave).toBe(i);
    for (let k = 0; k < 1800 && w.phase === "hunt"; k++) {
      const a = k * 0.039;
      game.command(p.id, ["input", Math.cos(a), Math.sin(a), true]);
      game.tick();
    }
    expect(w.phase).toBe(i === 5 ? "won" : "camp");
  }
  expect(p.level).toBeGreaterThan(1);
  expect(p.bag[9]).toBeGreaterThan(0);
});

it("chooses the reticle target over a closer enemy behind and emits one defeat", () => {
  const { game, p, w } = setup();
  game.command(p.id, ["start"]);
  const [front, back] = w.enemies;
  Object.assign(front!, { x: 0, z: -7, hp: 12 });
  Object.assign(back!, { x: 0, z: 3 });
  game.command(p.id, ["input", 0, 0, true, 0, -0.1, false]);
  game.tick();
  expect(p.channel).toBe(WINDUP);
  for (let i = 0; i < WINDUP; i++) game.tick();
  expect(back!.hp).toBe(back!.max);
  expect(game.flashes).toMatchObject([
    {
      kind: "cast",
      caster: p.id,
      victim: front!.id,
      element: 0,
      secondary: 5,
      damage: 12,
    },
    { kind: "defeat", victim: front!.id },
  ]);
  game.tick();
  expect(game.flashes.filter((f) => f.kind === "defeat")).toHaveLength(1);
  expect(p.xp).toBe(25);
});

it("rejects invalid angles, respects vertical aim and allows explicit assistance", () => {
  const { game, p, w } = setup();
  game.command(p.id, ["start"]);
  Object.assign(w.enemies[0]!, { x: 0, z: -6 });
  for (const aim of [
    [NaN, 0, false],
    [0, Infinity, true],
    [0, 0, "false"],
    [4, 0, false],
    [0, -2, true],
    [0, 0],
  ]) {
    game.command(p.id, ["input", 1, 0, true, ...aim]);
    game.tick();
  }
  expect(p.x).toBe(0);
  game.command(p.id, ["input", 0, 0, true, 0, 1.2, false]);
  game.tick();
  expect(p.mana).toBe(100);
  for (let i = 0; i < WINDUP; i++) game.tick();
  expect(p.mana).toBe(100 - spell(starter).mana);
  expect(game.flashes[0]?.height).toBeGreaterThan(8);
  expect(game.flashes[0]?.victim).toBeUndefined();
  expect(w.enemies[0]!.hp).toBe(w.enemies[0]!.max);
  game.command(p.id, ["input", 0, 0, false]);
  for (let i = 0; i < 18; i++) game.tick();
  game.command(p.id, ["input", 0, 0, true, 0, 1.2, true]);
  game.tick();
  expect(p.mana).toBe(100 - spell(starter).mana);
});

it("burning enemies grant loot and show a defeat exactly once", () => {
  const { game, p, w } = setup();
  game.command(p.id, ["start"]);
  Object.assign(w.enemies[0]!, { x: 0, z: -5, hp: spell(starter).damage + 1 });
  game.command(p.id, ["input", 0, 0, true, 0, -0.1, false]);
  for (let i = 0; i < WINDUP + 8; i++) game.tick();
  expect(game.flashes.map((f) => f.kind)).toEqual(["cast", "defeat"]);
  expect(w.kills).toBe(1);
  expect(p.xp).toBe(25);
});

it("keeps the viewpoint outside a palm trunk", () => {
  const { game, p } = setup();
  Object.assign(p, { x: -9, z: -5.5 });
  game.command(p.id, ["input", 0, -1, false, 0, 0, false]);
  for (let i = 0; i < 7; i++) game.tick();
  expect(p.z).toBeGreaterThan(-6.1);
  expect(p.z).toBeLessThan(-5.5);
});

it("casts once from a click, tracking the aim until release, even at camp", () => {
  const { game, p } = setup();
  game.command(p.id, ["input", 0, 0, true, 0, 0, false]);
  game.tick();
  expect(game.flashes).toHaveLength(0);
  game.command(p.id, ["input", 0, 0, false, Math.PI / 2, -Math.PI / 4, false]);
  for (let i = 0; i < 20; i++) game.tick();
  expect(game.flashes).toHaveLength(1);
  const event = game.flashes[0]!;
  expect(event.height).toBeCloseTo(0.06);
  expect(event.to.z).toBeCloseTo(0);
  expect(event.to.x).toBeCloseTo(1.48);
  expect(event.victim).toBeUndefined();
  expect(p.xp).toBe(0);
});

it("free aim strikes the first body on the ray and misses a nearby off-axis target", () => {
  const { game, p, w } = setup();
  game.command(p.id, ["start"]);
  const [far, close, side] = w.enemies;
  Object.assign(far!, { x: 0, z: -8 });
  Object.assign(close!, { x: 0, z: -5 });
  Object.assign(side!, { x: 1.4, z: -4 });
  game.command(p.id, ["input", 0, 0, true, 0, -0.12, false]);
  for (let i = 0; i <= WINDUP; i++) game.tick();
  expect(close!.hp).toBeLessThan(close!.max);
  expect(far!.hp).toBe(far!.max);
  expect(side!.hp).toBe(side!.max);
});

it("resolves a ground blast at the cursor but never chains from empty air", () => {
  for (const form of [1, 3]) {
    const { game, p, w } = setup();
    game.command(p.id, ["craft", [0, 1, 0, form, 0]]);
    game.command(p.id, ["start"]);
    const e = w.enemies[0]!;
    Object.assign(e, { x: 2, z: -4 });
    game.command(p.id, ["input", 0, 0, true, 0, -0.38, false]);
    for (let i = 0; i <= WINDUP; i++) game.tick();
    expect(e.hp < e.max).toBe(form === 1);
    expect(game.flashes[0]!.victim).toBeUndefined();
  }
});

it("keeps the boss warning fixed and hits only inside the marked radius on impact", () => {
  for (const offset of [-0.01, 0, 0.01]) {
    const { game, p, w } = setup();
    w.wave = 4;
    game.command(p.id, ["start"]);
    const boss = w.enemies.find((e) => e.kind === 3)!;
    w.enemies = [boss];
    Object.assign(boss, { x: 0, z: -3, cd: 0 });
    const hp = p.hp;
    game.tick();
    expect(boss.warning).toBe(BOSS_WINDUP);
    expect(boss.aim).toEqual({ x: 0, z: 0 });
    p.x = BOSS_RADIUS + offset;
    for (let i = 1; i < BOSS_WINDUP; i++) game.tick();
    expect(p.hp).toBe(hp);
    expect(boss.warning).toBe(1);
    game.tick();
    expect(p.hp).toBe(offset < 0 ? hp - 32 : hp);
    expect(game.flashes).toMatchObject([
      { kind: "strike", area: BOSS_RADIUS, to: { x: 0, z: 0 } },
    ]);
  }
});
