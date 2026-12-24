import type { Trim } from './trim';

/** `clip` is a file name inside the clips folder, never a full path: iOS can move the app folder. */
/** `duration` is the kept take's full length in seconds, from the recording timer; `trim` is the part to use. */
export type Scene = { text: string; clip?: string; takes: number; duration?: number; trim?: Trim };

/** Older saves stored a full path; keep only the file name. */
export const clipName = (stored: string) => stored.split('/').pop() ?? stored;

/**
 * Pairs each new text with the old scene it came from (its index, or -1), keeping the scenes in order: the
 * longest run of unchanged scenes wins, then the pairing that keeps more takes, then the one that moves fewer.
 */
function pairInOrder(old: Scene[], texts: string[]): number[] {
  const unit = old.length + 1;
  const worth = (i: number, j: number) => unit * unit + (old[i].clip ? unit : 0) + (i === j ? 1 : 0);
  // best[i][j]: the best total for old scenes from i on and new texts from j on.
  const best = Array.from({ length: old.length + 1 }, () => new Array<number>(texts.length + 1).fill(0));
  const paired = (i: number, j: number) => (old[i].text === texts[j] ? worth(i, j) + best[i + 1][j + 1] : 0);
  for (let i = old.length - 1; i >= 0; i--) {
    for (let j = texts.length - 1; j >= 0; j--) {
      best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], paired(i, j));
    }
  }
  const from = texts.map(() => -1);
  let i = 0;
  let j = 0;
  while (i < old.length && j < texts.length) {
    if (old[i].text === texts[j] && best[i][j] === paired(i, j)) from[j++] = i++;
    else if (best[i][j] === best[i + 1][j]) i++;
    else j++;
  }
  return from;
}

/**
 * Applies a newly pasted script. A take follows its scene's words: a scene with the same text keeps its
 * take even when scenes are added, removed or moved around it. Unchanged scenes are matched in order, so
 * lines that repeat keep their own takes; a scene that moved then gets the first unused one with its words.
 * Returns the new scenes and the takes that would be dropped (changed or removed scenes).
 */
export function planScript(old: Scene[], texts: string[]): { scenes: Scene[]; dropped: string[] } {
  const from = pairInOrder(old, texts);
  const used = new Set(from);
  const scenes = texts.map((text, i) => {
    const at = from[i] >= 0 ? from[i] : old.findIndex((s, j) => s.text === text && !used.has(j));
    if (at < 0) return { text, takes: 0 };
    used.add(at);
    return { ...old[at] };
  });
  const kept = new Set(scenes.map((s) => s.clip).filter(Boolean));
  const dropped = old.map((s) => s.clip).filter((c): c is string => !!c && !kept.has(c));
  return { scenes, dropped };
}

/** True when two texts differ only in spaces or line breaks, so a take of one still fits the other. */
export const sameWords = (a: string, b: string) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();

/** Changes one scene's words and nothing else. Without `keepTake` the scene is unrecorded again. */
export function editScene(scenes: Scene[], index: number, text: string, keepTake: boolean): Scene[] {
  return scenes.map((s, i) => (i !== index ? s : keepTake ? { ...s, text } : { text, takes: 0 }));
}
