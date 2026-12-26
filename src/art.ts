// Additional sprite IDs start at 112. Each value points to a transparent square WebP.
export const extraArt: Record<number, string> = {};
export function heroFrame(id: number, level = 0) {
  return id < 14
    ? level
      ? 32 + 16 * level + id
      : id
    : 112 + (id - 14) * 4 + level;
}
export function enemyFrame(id: number) {
  return id < 14 ? 16 + id : 1024 + id;
}
