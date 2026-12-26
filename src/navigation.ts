import type { Selection } from "./render";
import { save, readSave, type Stats } from "./save";
import { game } from "./engine";
import { maps, type Board } from "./maps";
const empty = (): Selection => ({ hero: -1, k: -1, moving: -1 });
function readStats(): Stats {
  try {
    return JSON.parse(localStorage.stats1 || "{}") ?? {};
  } catch {
    return {};
  }
}
function initial() {
  const preview = import.meta.env.DEV && location.search === "?preview";
  const saved = readSave(localStorage.hamster);
  const g = preview
    ? game(JSON.parse(sessionStorage.preview))
    : (saved ?? game(maps[0]));
  return {
    g,
    home: !preview,
    resumable: !!saved,
    sel: empty(),
    menu: preview ? "" : "home",
    stats: readStats(),
    done: false,
  };
}

export const s = initial();
const listeners = new Set<() => void>();
export function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}
export function sync() {
  for (const fn of listeners) fn();
}
export function open(m = "") {
  s.menu = m;
  sync();
}
export function reset() {
  s.sel = empty();
  sync();
}
export function choose(k: number) {
  const a = s.sel,
    g = s.g;
  if (s.menu || g.end) return;
  if (k < 0) {
    reset();
    return;
  }
  const t = g.towers.find((t) => t.k === k);
  if (a.moving >= 0) {
    a.k = k;
  } else if (t) {
    a.hero = -1;
    a.k = k;
  } else a.k = k;
  sync();
}
export function start(board: Board, d: number, m: number) {
  s.home = false;
  s.resumable = true;
  s.g = game(board, d, m);
  s.done = false;
  reset();
  open();
  save(s.g, s.stats);
}

export function home() {
  s.resumable = !s.g.end;
  s.home = true;
  s.sel = empty();
  save(s.g, s.stats);
  open("home");
}
export function resume() {
  if (!s.resumable) return;
  s.home = false;
  open();
}
