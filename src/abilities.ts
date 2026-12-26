import type { Game, Tower, Enemy } from "./engine";
import { dist } from "./maps";
type Shot = {
  fx: typeof import("./engine").effect;
  g: Game;
  t: Tower;
  e: Enemy;
  targets: Enemy[];
  hit: (e: Enemy) => void;
};
export const skills: Record<string, (s: Shot) => void> = {
  chain: ({ fx, g, e, targets, hit }) => {
    const seen = new Set([e]);
    hit(e);
    for (let i = 0; i < 2; i++) {
      const next = targets.find((a) => !seen.has(a) && dist(e, a) < 2);
      if (!next) break;
      fx(g, e, next, "seed", 0.15, 97);
      hit(next);
      seen.add(next);
      e = next;
    }
  },
  roll: ({ targets, e, hit }) =>
    targets
      .filter((a) => a.route === e.route && Math.abs(e.pos - a.pos) < 3)
      .forEach(hit),

  honey: ({ fx, g, e, hit }) => {
    hit(e);
    fx(g, e, { x: e.x, y: e.y }, "honey", 3);
  },
  lure: ({ fx, g, e, hit }) => {
    hit(e);
    e.back = 1.3;
    fx(g, e, { x: e.x, y: e.y }, "lure", 1.3, 105);
  },
};
