// Trimming a take: which part of it plays and is saved. Pure logic, no expo imports, so it can be unit tested.

/** The kept part of a take, in seconds from its first frame. The file itself is never cut. */
export type Trim = { start: number; end: number };

/** The shortest part that can be kept, in seconds. */
export const MIN_TRIM = 0.5;
/** An end this close to the take's own snaps to it: too little to see, and a trim is easy to undo by hand. */
const EDGE = 0.08;

const hundredths = (n: number) => Math.round(n * 100) / 100;
const between = (n: number, low: number, high: number) => Math.min(Math.max(n, low), Math.max(low, high));

/** Moves the start to `to`, inside the take and at least MIN_TRIM before the end. */
export const moveStart = (t: Trim, to: number): Trim => ({
  ...t,
  start: to < EDGE ? 0 : hundredths(between(to, 0, t.end - MIN_TRIM)),
});

/** Moves the end to `to`, inside the take and at least MIN_TRIM after the start. */
export const moveEnd = (t: Trim, to: number, length: number): Trim => ({
  ...t,
  end: to > length - EDGE ? length : hundredths(Math.min(length, Math.max(to, t.start + MIN_TRIM))),
});

/** What to show for a take of this length: its trim, kept inside the take, or all of it. */
export function openTrim(trim: Trim | undefined, length: number): Trim {
  if (!trim) return { start: 0, end: length };
  const end = Math.min(trim.end, length);
  return { start: between(trim.start, 0, end - MIN_TRIM), end };
}

/** The trim to store, or undefined when it keeps the whole take. */
export function storedTrim({ start, end }: Trim, length: number): Trim | undefined {
  return start === 0 && end === length ? undefined : { start, end };
}

/** Seconds of a take that play and are saved, or undefined when its length was never stored. */
export const takeSeconds = (take: { duration?: number; trim?: Trim }) =>
  take.trim ? take.trim.end - take.trim.start : take.duration;

/** "0:05.3", "1:05.0": to the tenth of a second. */
export function tenths(seconds: number): string {
  const t = Math.max(0, Math.round(seconds * 10));
  const s = Math.floor(t / 10);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}.${t % 10}`;
}

/** The middle of each of `count` equal parts of the take: one picture each for the filmstrip. */
export const frameTimes = (length: number, count: number) =>
  Array.from({ length: count }, (_, i) => ((i + 0.5) / count) * length);
