import {
  record,
  unlocked,
  completed,
  thresholds,
  type Stats,
} from "./progression";
import { expect, test } from "vitest";
import { maps, cells, validate, buildable, dist } from "./maps";
import {
  game,
  keepPlaying,
  step,
  spawn,
  place,
  upgrade,
  sell,
  compatible,
  refund,
  movable,
} from "./engine";
import { serialize, restore } from "./save";
import { wave } from "./waves";
import { heroes, bugs } from "./catalog";
test("conectividad y geometrías distintas", () => {
  expect(maps.length).toBeGreaterThanOrEqual(30);
  expect(new Set(maps[29].tiles).size).toBe(8);
  expect(new Set(maps.map((m) => JSON.stringify(m.paths))).size).toBe(
    maps.length,
  );
  for (const m of maps) expect(validate(m)).toBe("");
  expect(validate({ ...maps[0], paths: [[0, 100]] })).toBeTruthy();
});
test("costes, ocupación, rey único, evolución y venta", () => {
  const g = game(maps[0]);
  g.experience = 125;
  g.seeds = 4000;
  const [a, b] = cells.filter((c) => buildable(g.board, c.id));
  const t = place(g, 13, a.id)!;
  expect(place(g, 13, b.id)).toBeUndefined();
  expect(place(g, 2, a.id)).toBeUndefined();
  expect(place(g, 2, g.board.paths[0][0])).toBeUndefined();
  for (let i = 0; i < 5; i++) upgrade(g, t);
  expect(t.level).toBe(3);
  sell(g, t);
  sell(g, t);
  expect(g.seeds).toBe(4000 - t.spent + refund(t));
});
test("vuelo, túneles y producción", () => {
  expect(compatible(0, 6)).toBe(false);
  expect(compatible(5, 6)).toBe(true);
  const g = game(maps[0]),
    [a, b] = cells.filter((c) => g.board.tiles[c.id] === 7);
  g.experience = 125;
  const t = place(g, 10, a.id)!;
  expect(movable(g, t, b.id)).toBe(true);
  step(g);
  expect(g.time).toBe(0);
  g.running = true;
  step(g);
  expect(g.seeds).toBeGreaterThan(450);
});
test("guardar durante oleada y reanudar", () => {
  const g = game(maps[2]);
  g.running = true;
  step(g);
  const h = restore(serialize(g));
  step(g);
  step(h);
  expect(g).toEqual(h);
  expect(restore("mal").board.id).toBe(1);
});
test("jefes, oleadas y habilidades", () => {
  const seen = new Set(
    maps.flatMap((m) =>
      Array.from({ length: m.waves }, (_, i) => wave(m, i + 1)).flat(),
    ),
  );
  expect(seen.size).toBe(bugs.length);
  for (const [id, h] of heroes.entries()) {
    const g = game(maps[0]);
    g.running = true;
    g.experience = 125;
    const t = place(g, id, 45)!;
    expect(t).toBeDefined();
    g.timer = 1;
    spawn(g, 3, 0);
    for (let tick = 0; tick < 15; tick++) step(g);
    if (!h.support) expect(g.enemies[0].hp).toBeLessThan(g.enemies[0].max);
  }
});
test("derrota y supervivencia", () => {
  const g = game(maps[0], 3, 2);
  g.running = g.auto = true;
  for (let i = 0; i < 3000 && !g.end; i++) step(g);
  expect(g.food).toBe(0);
});
test.each(maps)(
  "campaña normal $name",
  (m) => {
    const g = game(
      m,
      1,
      0,
      maps.slice(0, m.id - 1).reduce((n, b) => n + b.waves, 0),
    );
    const scores = cells
      .filter((c) => buildable(m, c.id))
      .map((c) => ({
        k: c.id,
        score:
          m.paths.filter((p) => dist(c, cells[p[0]]) < 2).length * 2 +
          m.paths.flat().filter((k) => dist(c, cells[k]) <= 3).length,
      }))
      .sort((a, b) => b.score - a.score);
    for (let tick = 0; tick < 60000 && !g.end && !g.milestone; tick++) {
      if (!g.running) {
        for (const a of scores) {
          const t =
            g.towers.find((t) => t.k === a.k) ??
            place(
              g,
              g.towers.length === 0 && g.experience >= thresholds[13]
                ? 13
                : g.experience >= 6 && g.towers.length % 2 === 0
                  ? 4
                  : 0,
              a.k,
            );
          if (!t) break;
          while (
            t.level < 3 &&
            g.seeds >= Math.round(heroes[t.id].cost * (1 + t.level * 0.6))
          )
            upgrade(g, t);
        }
        g.running = true;
      }
      step(g);
    }
    expect(g.milestone).toBe(true);
    expect(g.end).toBe("");
  },
  20000,
);
test("configuración, impactos diferidos y resistencia de la araña", () => {
  const b = { ...maps[0], groups: { 1: [4] } };
  const g = game(b);
  expect(g.queue).toEqual([4]);
  g.running = true;
  place(g, 0, 45);
  step(g);
  expect(g.enemies[0].hp).toBe(g.enemies[0].max);
  expect(g.shots.length).toBe(1);
  for (let i = 0; i < 8; i++) step(g);
  expect(g.enemies[0].hp).toBeLessThan(g.enemies[0].max);
  g.enemies[0].hp = 0;
  step(g);
  expect(g.enemies.map((a) => a.id)).toEqual([0, 0]);
});
test("última oleada del modo infinito", () => {
  const g = game(maps[0], 1, 2);
  g.round = g.board.waves;
  g.queue = [];
  g.running = true;
  step(g);
  expect(g.end).toBe("");
  expect(g.round).toBe(g.board.waves + 1);
});
test("estabilidad con 500 enemigos y 40 defensores", () => {
  const g = game(maps[0]);
  g.experience = 125;
  g.seeds = 50000;
  g.running = true;
  for (let i = 0; i < 500; i++) spawn(g, i % 10, 0, i % 9);
  for (const a of cells.filter((a) => buildable(g.board, a.id)).slice(0, 40))
    place(g, a.id % 12, a.id);
  for (let i = 0; i < 90; i++) step(g);
  expect(g.enemies.every((e) => Number.isFinite(e.x + e.y + e.hp))).toBe(true);
});
test("el objetivo persiste, detiene el automático y conserva el progreso al perder", () => {
  const g = game(maps[0]),
    stats: Stats = {};
  const t = place(g, 0, 45);
  g.round = 10;
  g.auto = g.running = true;
  g.queue = [];
  expect(unlocked(stats, maps[1])).toBe(false);
  step(g);
  record(g, stats);
  record(g, stats);
  expect(unlocked(stats, maps[1])).toBe(true);
  expect(unlocked(stats, maps[2])).toBe(false);
  expect(completed(stats)).toBe(10);
  const h = restore(serialize(g));
  expect(h.running).toBe(false);
  expect(h.milestone).toBe(true);
  keepPlaying(h);
  expect(h.round).toBe(11);
  expect(h.towers[0]).toEqual(t);
  expect(h.running).toBe(true);
  h.food = 0;
  step(h);
  record(h, stats);
  expect(stats[1].stars).toBe(3);
  expect(completed(stats)).toBe(10);
});
test("libre pasa el objetivo automáticamente y desbloquea defensores sin abrir mapas", () => {
  const g = game(maps[0], 1, 1),
    stats: Stats = {};
  expect(place(g, 2, 45)).toBeUndefined();
  g.running = true;
  for (let i = 1; i <= 12; i++) {
    g.queue = [];
    step(g);
    record(g, stats);
    expect(g.running).toBe(true);
    expect(g.milestone).toBe(false);
    if (i === 2) expect(place(g, 2, 45)).toBeDefined();
  }
  expect(unlocked(stats, maps[1])).toBe(false);
  expect(completed(stats)).toBe(12);
  expect(thresholds).toHaveLength(heroes.length);
});

test("migración de guardado v1, récords previos y defensores colocados", () => {
  const old = game(maps[0], 1, 0, 120);
  place(old, 13, 45);
  const raw = JSON.parse(serialize(old));
  raw.version = 1;
  for (const field of [
    "experience",
    "milestone",
    "stars",
    "countedKills",
    "countedRounds",
  ])
    delete raw.data[field];
  raw.data.round = 4;
  const g = restore(JSON.stringify(raw));
  const stats: Stats = { 1: { stars: 2, record: 10, kills: 100 } };
  expect(g.towers[0].id).toBe(13);
  expect(unlocked(stats, maps[1])).toBe(true);
  record(g, stats);
  expect(completed(stats)).toBe(13);
  expect(restore(serialize(g)).countedRounds).toBe(3);
});
test("último mapa y oleadas posteriores no repiten la recompensa de campaña", () => {
  const g = game(maps.at(-1)!);
  g.round = g.board.waves;
  g.queue = [];
  g.running = true;
  g.food = 1;
  step(g);
  expect(g.milestone).toBe(true);
  expect(g.stars).toBe(1);
  keepPlaying(g);
  g.queue = [];
  step(g);
  expect(g.milestone).toBe(false);
  expect(g.round).toBe(g.board.waves + 2);
  expect(g.stars).toBe(1);
});
