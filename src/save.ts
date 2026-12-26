import { record, type Stats } from "./progression";
export type { Stats } from "./progression";
import { game, type Game } from "./engine";
import { maps } from "./maps";
export function readSave(raw: string | null) {
  try {
    const s = JSON.parse(raw || "null");
    if (
      (s?.version === 1 || s?.version === 2) &&
      maps[s.map - 1] &&
      Array.isArray(s.data.towers) &&
      s.data.food > 0 &&
      !s.data.end
    )
      return {
        ...game(maps[s.map - 1], s.data.difficulty, s.data.mode),
        ...s.data,
        board: maps[s.map - 1],
      } as Game;
  } catch {
    /* incompatible save */
  }
  return null;
}
export function restore(raw: string | null) {
  return readSave(raw) ?? game(maps[0]);
}
export function serialize({ board, ...data }: Game) {
  return JSON.stringify({ version: 2, map: board.id, data });
}
export function save(g: Game, stats: Stats) {
  if (import.meta.env.DEV && location.search === "?preview") return false;
  record(g, stats);
  try {
    localStorage.setItem("hamster", serialize(g));
    localStorage.setItem("stats1", JSON.stringify(stats));
    return true;
  } catch {
    /* private mode */
    return false;
  }
}
