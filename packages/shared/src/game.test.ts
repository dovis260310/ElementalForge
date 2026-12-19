import { it, expect } from "vitest";
import { Game, spell, valid, RADIUS, starter } from "./index.js";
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
