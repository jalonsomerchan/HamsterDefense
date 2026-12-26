import type { Board } from "./maps";
export function wave(b: Board, n: number) {
  if (b.groups?.[n]) return [...b.groups[n]];
  const pool = Math.min(10, n + Math.floor(b.family / 2));
  const group = Array.from({ length: 7 + 2 * n + b.family * 3 }, (_, i) =>
    i % 3 === 0 ? pool - 1 : (i * 7 + Math.floor(i / 3) + b.id + n) % pool,
  );
  if (n % 5 === 0 || n === b.waves)
    group.push(
      10 + ((b.family + Math.floor(n / 5) - 1 + (n === b.waves ? 1 : 0)) % 4),
    );
  return group;
}
