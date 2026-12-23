/**
 * Splits `count` scene dots into rows that fit `room` px and differ by at most one dot
 * (13 is 7 + 6, 25 is 9 + 8 + 8). Each dot is `dot` px wide with `gap` px between dots.
 */
export function dotRows(count: number, room: number, dot: number, gap: number): number[] {
  if (count <= 0) return [];
  // n dots take n * dot + (n - 1) * gap, so the last dot needs no trailing gap.
  const fit = Math.max(1, Math.floor((room + gap) / (dot + gap)));
  const rows = Math.ceil(count / fit);
  const base = Math.floor(count / rows);
  const extra = count % rows;
  return Array.from({ length: rows }, (_, r) => base + (r < extra ? 1 : 0));
}
