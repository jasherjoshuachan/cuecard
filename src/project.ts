/** `clip` is a file name inside the clips folder, never a full path: iOS can move the app folder. */
/** `duration` is the kept take's length in seconds, from the recording timer. */
export type Scene = { text: string; clip?: string; takes: number; duration?: number };

/** Older saves stored a full path; keep only the file name. */
export const clipName = (stored: string) => stored.split('/').pop() ?? stored;

/**
 * Applies a newly pasted script. A take follows its scene's words: a scene with the same text keeps its
 * take even when scenes are added, removed or moved around it. When a text appears more than once, the
 * scene at the same position wins, then the first one not used yet.
 * Returns the new scenes and the takes that would be dropped (changed or removed scenes).
 */
export function planScript(old: Scene[], texts: string[]): { scenes: Scene[]; dropped: string[] } {
  const used = new Set<number>();
  const from = texts.map((text, i) => {
    if (old[i]?.text !== text) return -1;
    used.add(i);
    return i;
  });
  const scenes = texts.map((text, i) => {
    let at = from[i];
    if (at < 0) at = old.findIndex((s, j) => s.text === text && !used.has(j));
    if (at < 0) return { text, takes: 0 };
    used.add(at);
    return { ...old[at] };
  });
  const kept = new Set(scenes.map((s) => s.clip).filter(Boolean));
  const dropped = old.map((s) => s.clip).filter((c): c is string => !!c && !kept.has(c));
  return { scenes, dropped };
}
