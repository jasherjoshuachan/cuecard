// Reading-time estimates and take lengths. Pure logic, no expo imports, so it can be unit tested.
import type { Scene } from './project';
import { takeSeconds } from './trim.ts'; // with .ts, so Node can run the tests

/** Comfortable on-camera reading pace, words per second (about 150 words a minute). */
export const WORDS_PER_SECOND = 2.5;

export const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Seconds to read one scene aloud, rounded up; at least 1 for any words, 0 for none. */
export function readingSeconds(text: string): number {
  const words = wordCount(text);
  return words === 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_SECOND));
}

/** Seconds to read the whole script. */
export const scriptReadingSeconds = (scenes: Pick<Scene, 'text'>[]) =>
  scenes.reduce((sum, s) => sum + readingSeconds(s.text), 0);

/** Total length of the kept takes as trimmed, in seconds. Scenes without a clip or a stored length count as 0. */
export const keptSeconds = (scenes: Pick<Scene, 'clip' | 'duration' | 'trim'>[]) =>
  scenes.reduce((sum, s) => sum + ((s.clip && takeSeconds(s)) || 0), 0);

/** "0:08", "1:05": minutes and seconds, for a column of lengths. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

/** "8 s" under a minute, "1:05" from a minute up. Rounds to whole seconds. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return s < 60 ? `${s} s` : clock(s);
}
