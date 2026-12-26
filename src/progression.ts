import { rules } from "./catalog";
import type { Game } from "./engine";
import type { Board } from "./maps";
export type Stats = Record<
  number,
  { stars: number; record: number; kills: number; completed?: number }
>;
export const thresholds = [0, 0, 2, 4, 6, 10, 16, 24, 34, 46, 60, 78, 100, 120];
export function available(total: number, id: number) {
  return total >= (thresholds[id] ?? 0);
}
export function unlocked(stats: Stats, b: Board) {
  return b.id === 1 || !!stats[b.id]?.stars || !!stats[b.id - 1]?.stars;
}
export function completed(stats: Stats) {
  return Object.values(stats).reduce(
    (sum, a) =>
      sum + (a.completed ?? Math.max(0, a.record - (a.stars ? 0 : 1))),
    0,
  );
}
export function award(g: Game) {
  const max = rules.food[g.difficulty];
  return g.food === max ? 3 : g.food >= max / 2 ? 2 : 1;
}
// Commit each run's deltas only once, including after a reload or a defeat.
export function record(g: Game, stats: Stats) {
  const id = g.board.id;
  const old = stats[id] ?? { stars: 0, record: 0, kills: 0, completed: 0 };
  const cleared = g.round - 1;
  stats[id] = {
    stars: Math.max(old.stars, g.stars),
    record: Math.max(old.record, cleared),
    kills: old.kills + g.kills - g.countedKills,
    completed: completed({ [id]: old }) + cleared - g.countedRounds,
  };
  g.countedRounds = cleared;
  g.countedKills = g.kills;
}
