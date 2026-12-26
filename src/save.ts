import { game, type Game } from "./engine";
import { maps } from "./maps";
export function readSave(raw: string | null) {
  try {
    const s = JSON.parse(raw || "null");
    if (
      s?.version === 1 &&
      maps[s.map - 1] &&
      Array.isArray(s.data.towers) &&
      s.data.food > 0 &&
      !s.data.end
    )
      return { shots: [], ...s.data, board: maps[s.map - 1] } as Game;
  } catch {
    /* incompatible save */
  }
  return null;
}
export function restore(raw: string | null) {
  return readSave(raw) ?? game(maps[0]);
}
export function serialize({ board, ...data }: Game) {
  return JSON.stringify({ version: 1, map: board.id, data });
}
export type Stats = Record<
  number,
  { stars: number; record: number; kills: number }
>;
export function save(g: Game, stats: Stats) {
  if (import.meta.env.DEV && location.search === "?preview") return false;
  try {
    localStorage.setItem("hamster", serialize(g));
    localStorage.setItem("stats1", JSON.stringify(stats));
    return true;
  } catch {
    /* private mode */
    return false;
  }
}
