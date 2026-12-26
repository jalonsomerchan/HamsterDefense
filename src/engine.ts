import { available, award } from "./progression";
import { skills } from "./abilities";
import { cells, dist, hex, buildable, type P, type Board } from "./maps";
import { heroes, bugs, rules } from "./catalog";
import { wave } from "./waves";
export type Tower = {
  k: number;
  id: number;
  level: number;
  spent: number;
  cd: number;
};
export type Enemy = P & {
  uid: number;
  id: number;
  route: number;
  pos: number;
  hp: number;
  max: number;
  slow: number;
  stop: number;
  back: number;
  poison: number;
  age: number;
  fast: boolean;
  px: number;
  py: number;
  hit: number;
};
type Missile = {
  t: Tower;
  uid: number;
  power: number;
  air: boolean;
  pierce: boolean;
  left: number;
  returning: boolean;
};
type Effect = P & {
  to: P;
  kind: string;
  left: number;
  total: number;
  icon: number;
};
export const price = (t: Tower) =>
  Math.round(heroes[t.id].cost * (1 + t.level * 0.6));
export const refund = (t: Tower) => Math.floor(t.spent * rules.refund);
export const perk = (t: Tower, p: string) =>
  heroes[t.id].perks.slice(0, t.level).includes(p);
export const range = (b: Board, t: Tower) =>
  heroes[t.id].range + (b.tiles[t.k] === 6 ? rules.hill : 0);
export function game(board: Board, difficulty = 1, mode = 0, experience = 0) {
  const food = rules.food[difficulty];
  return {
    board,
    experience,
    milestone: false,
    stars: 0,
    countedRounds: 0,
    countedKills: 0,
    difficulty,
    mode,
    food,
    seeds: rules.seeds[difficulty],
    towers: [] as Tower[],
    enemies: [] as Enemy[],
    fx: [] as Effect[],
    shots: [] as Missile[],
    round: 1,
    queue: wave(board, 1),
    spawned: 0,
    timer: 0,
    uid: 0,
    running: false,
    end: "",
    auto: mode === 1,
    speed: 1,
    kills: 0,
    time: 0,
  };
}
export type Game = ReturnType<typeof game>;
export function allowed(g: Game, id: number, k: number) {
  return (
    !!heroes[id] &&
    available(g.experience, id) &&
    buildable(g.board, k) &&
    !g.towers.some((t) => t.k === k) &&
    g.towers.filter((t) => t.id === id).length < heroes[id].limit &&
    g.seeds >= heroes[id].cost
  );
}
export function place(g: Game, id: number, k: number) {
  if (!allowed(g, id, k)) return;
  const t = { id, k, level: 0, spent: heroes[id].cost, cd: 0 };
  g.seeds -= t.spent;
  g.towers.push(t);
  return t;
}
export function upgrade(g: Game, t: Tower) {
  const cost = price(t);
  if (t.level >= 3 || cost > g.seeds || !g.towers.includes(t)) return;
  t.spent += cost;
  g.seeds -= cost;
  t.level++;
  effect(g, cells[t.k], cells[t.k], "up", 0.55, 43 + t.level);
}
export function sell(g: Game, t: Tower) {
  if (!g.towers.includes(t)) return;
  g.seeds += refund(t);
  g.towers.splice(g.towers.indexOf(t), 1);
}
export const nearby = (g: Game, t: Tower, k: number) =>
  hex(cells[t.k], cells[k]) <= range(g.board, t);
export function movable(g: Game, t: Tower, k: number) {
  return (
    buildable(g.board, k) &&
    !g.towers.some((a) => a.k === k) &&
    ((g.board.tiles[t.k] === 7 && g.board.tiles[k] === 7) ||
      g.towers.some((a) => heroes[a.id].skill === "dig" && nearby(g, a, t.k)))
  );
}
const retired: Enemy[] = [],
  particles: Effect[] = [];
export function effect(
  g: Game,
  a: P,
  to: P,
  kind: string,
  total: number,
  icon = -1,
) {
  g.fx.push(
    Object.assign(particles.pop() ?? {}, {
      x: a.x,
      y: a.y,
      to,
      kind,
      total,
      left: total,
      icon,
    }),
  );
}
export function spawn(
  g: Game,
  id: number,
  route: number,
  pos = 0,
  small = false,
) {
  const b = bugs[id],
    path = g.board.paths[route],
    p = cells[path[Math.floor(pos)]];
  const fast = !b.boss && g.round >= 4 && g.uid % 5 === 0;
  const hp =
    b.hp *
    (1 + 0.11 * (g.round - 1) + g.board.family * 0.13) *
    rules.strength[g.difficulty] *
    (small ? 0.4 : 1);
  g.enemies.push(
    Object.assign(retired.pop() ?? {}, {
      uid: ++g.uid,
      id,
      route,
      pos,
      hp,
      max: hp,
      fast,
      x: p.x,
      y: p.y,
      px: p.x,
      py: p.y,
      slow: 0,
      stop: 0,
      back: 0,
      poison: 0,
      age: 0,
      hit: 0,
    }),
  );
}
const dt = rules.step;
const pathsCache = new WeakMap<Board, number[][]>();
function move(g: Game, e: Enemy) {
  const b = bugs[e.id],
    s = b.skill;
  let path = g.board.paths[e.route];
  if (s === "jump") {
    if (!pathsCache.has(g.board))
      pathsCache.set(
        g.board,
        g.board.paths.map((p) =>
          p.filter(
            (_, i) => i % g.board.jumpStride === 0 || i === p.length - 1,
          ),
        ),
      );
    path = pathsCache.get(g.board)![e.route];
  }
  e.age += dt;
  e.slow -= dt;
  e.stop -= dt;
  e.back -= dt;
  e.hit -= dt;
  if (e.poison > 0) {
    e.poison -= dt;
    e.hp -= dt * 6;
  }
  if (Math.floor(e.age / 4) > Math.floor((e.age - dt) / 4)) {
    if (s === "summon") spawn(g, 0, e.route, e.pos);
    if (s === "heal") e.hp = Math.min(e.max, e.hp + e.max * 0.06);
  }
  const i = Math.floor(e.pos),
    a = cells[path[i]],
    z = cells[path[i + 1]];
  if (!z) return true;
  const speed =
    b.speed *
    (e.fast ? 1.45 : 1) *
    (s === "sprint" && e.age % 4 < 1 ? 2 : 1) *
    (g.board.ice.includes(a.id) ? 1.7 : 1);
  e.pos = Math.max(
    0,
    e.pos +
      (dt *
        speed *
        (e.stop > 0 ? 0 : e.back > 0 ? -0.9 : e.slow > 0 ? 0.48 : 1)) /
        dist(a, z),
  );
  const j = Math.floor(e.pos),
    u = cells[path[j]],
    v = cells[path[j + 1]];
  if (!v) return true;
  e.px = e.x;
  e.py = e.y;
  e.x = u.x + (v.x - u.x) * (e.pos - j);
  e.y = u.y + (v.y - u.y) * (e.pos - j);
  return false;
}
class Index {
  bins = new Map<number, Enemy[]>();
  constructor(es: Enemy[]) {
    for (const e of es) {
      const key = Math.floor(e.x) + 32 * Math.floor(e.y);
      if (!this.bins.has(key)) this.bins.set(key, []);
      this.bins.get(key)!.push(e);
    }
  }
  around(p: P, r: number) {
    const found: Enemy[] = [];
    for (let y = Math.floor(p.y - r); y <= p.y + r; y++)
      for (let x = Math.floor(p.x - r); x <= p.x + r; x++) {
        const list = this.bins.get(x + y * 32);
        if (list)
          for (const e of list)
            if (e.hp > 0 && dist(e, p) <= r + 0.001) found.push(e);
      }
    return found;
  }
}
export function compatible(id: number, enemy: number, air = false) {
  return air || heroes[id].air || !bugs[enemy].air;
}
function fire(g: Game, t: Tower, index: Index) {
  t.cd -= dt;
  if (t.cd > 0) return;
  const h = heroes[t.id],
    p = cells[t.k],
    skill = h.skill;
  const allies = g.towers.filter((a) => a !== t && nearby(g, a, t.k));
  const aura = (name: string, base = "") =>
    Math.max(
      0,
      ...allies.map((a) =>
        perk(a, name) || heroes[a.id].skill === base
          ? g.board.tiles[a.k] === 5
            ? rules.flowers
            : 1
          : 0,
      ),
    );
  t.cd = h.delay / (1 + 0.35 * aura("Aura rápida", "music") + 0.1 * t.level);
  const power =
    h.power * (1 + t.level * 0.5 + 0.4 * aura("Aura de fuerza", "king"));
  if (h.support) {
    if (skill === "music") effect(g, p, p, "up", 0.6, 107);
    if (skill === "farm") {
      g.seeds += Math.round(
        power * (g.board.tiles[t.k] === 5 ? rules.flowers : 1),
      );
      effect(g, p, p, "up", 0.65, 14);
    }
    return;
  }
  const air = !!aura("Aura aérea"),
    pierce = perk(t, "Ignora coraza") || aura("Aura perforante");
  const targets = index
    .around(p, range(g.board, t))
    .filter((e) => compatible(t.id, e.id, air))
    .sort((a, b) => b.pos - a.pos);
  if (!targets.length) {
    t.cd = 0.1;
    return;
  }
  for (const e of targets.slice(0, perk(t, "Doble objetivo") ? 2 : 1)) {
    const left = skill === "bee" ? 0.38 : 0.2;
    effect(g, p, e, skill, left, h.projectile);
    g.shots.push({
      t: { ...t },
      uid: e.uid,
      power,
      air,
      pierce: !!pierce,
      left,
      returning: false,
    });
  }
}
function impact(g: Game, index: Index, m: Missile, e: Enemy) {
  const { t, power, air, pierce } = m,
    skill = heroes[t.id].skill;
  const targets = index.around(e, 3).filter((a) => compatible(t.id, a.id, air));
  function hit(a: Enemy) {
    const b = bugs[a.id];
    if (
      !pierce &&
      ((b.skill === "reflect" && Math.floor(a.age * 4) % 4 === 0) ||
        (b.skill === "shield" && a.age % 5 < 1))
    )
      return;
    a.hp -= Math.max(1, power - (pierce ? 0 : b.armor));
    a.hit = 0.11;
    if (["ice", "king"].includes(skill) || perk(t, "Ralentiza")) a.slow = 1.6;
    if (skill === "trap" || perk(t, "Congelación"))
      a.stop = b.boss ? 0.14 : skill === "trap" ? 0.85 : 0.22;
    if (perk(t, "Veneno")) a.poison = 2;
  }
  if (skill === "return" && !m.returning) {
    effect(g, e, cells[t.k], "return", 0.26, 103);
    g.shots.push({ ...m, left: 0.26, returning: true });
  }
  if (skills[skill]) skills[skill]({ fx: effect, g, t, e, targets, hit });
  else hit(e);
  if (["ice", "king", "blast"].includes(skill) || perk(t, "Explosión")) {
    effect(g, e, e, "area", 0.25);
    for (const a of index.around(e, 1.35))
      if (a !== e && compatible(t.id, a.id, air)) hit(a);
  }
}
export function step(g: Game) {
  if (!g.running || g.end || g.milestone) return;
  g.time += dt;
  g.timer -= dt;
  if (g.spawned < g.queue.length && g.timer <= 0) {
    spawn(g, g.queue[g.spawned], g.spawned % g.board.paths.length);
    g.spawned++;
    g.timer = Math.max(0.22, g.board.interval - g.round * 0.04);
  }
  for (let i = g.enemies.length - 1; i >= 0; i--) {
    const e = g.enemies[i],
      b = bugs[e.id];
    if (e.hp <= 0 || move(g, e)) {
      for (const f of g.fx) if (f.to === e) f.to = { x: e.x, y: e.y };
      if (e.hp <= 0) {
        g.kills++;
        g.seeds += b.reward;
        effect(g, e, { x: e.x, y: e.y }, "poof", 0.42, b.sprite);
        if (b.skill === "split")
          for (let j = 0; j < 2; j++)
            spawn(g, 0, e.route, Math.max(0, e.pos - j * 0.4), true);
      } else g.food = Math.max(0, g.food - b.theft);
      retired.push(...g.enemies.splice(i, 1));
    }
  }
  const index = new Index(g.enemies);
  for (let i = g.fx.length - 1; i >= 0; i--) {
    const f = g.fx[i];
    f.left -= dt;
    if (f.left <= 0) particles.push(...g.fx.splice(i, 1));
    else if (f.kind === "honey")
      for (const e of index.around(f, 1)) if (!bugs[e.id].air) e.slow = 0.5;
  }
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const m = g.shots[i];
    m.left -= dt;
    if (m.left > 0) continue;
    g.shots.splice(i, 1);
    const e = g.enemies.find((a) => a.uid === m.uid);
    if (e && e.hp > 0) impact(g, index, m, e);
  }
  for (const t of g.towers) fire(g, t, index);
  if (!g.food) g.end = "Sin comida";
  else if (g.spawned === g.queue.length && !g.enemies.length) {
    g.shots.length = 0;
    g.fx.length = 0;
    g.seeds += rules.bonus;
    g.experience++;
    if (g.round === g.board.waves && g.mode === 0) {
      g.stars = award(g);
      g.milestone = true;
    }
    g.round++;
    g.queue = wave(g.board, g.round);
    g.spawned = g.timer = 0;
    g.running = g.auto && !g.milestone;
  }
  if (g.end) g.running = false;
}
export function relocate(g: Game, t: Tower, k: number) {
  if (g.towers.includes(t) && movable(g, t, k)) t.k = k;
}

export function keepPlaying(g: Game) {
  if (!g.milestone) return;
  g.milestone = false;
  g.running = true;
}
