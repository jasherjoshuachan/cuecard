/** `clip` is a file name inside the clips folder, never a full path: iOS can move the app folder. */
/** `duration` is the kept take's length in seconds, from the recording timer. */
export type Scene = { text: string; clip?: string; takes: number; duration?: number };

/** Older saves stored a full path; keep only the file name. */
export const clipName = (stored: string) => stored.split('/').pop() ?? stored;

/**
 * Applies a newly pasted script. A scene keeps its take when its text is unchanged at the same
 * position. Returns the new scenes and the takes that would be dropped (changed or removed scenes).
 */
export function planScript(old: Scene[], texts: string[]): { scenes: Scene[]; dropped: string[] } {
  const scenes = texts.map((text, i) => {
    const prev = old[i];
    return prev && prev.text === text ? { ...prev } : { text, takes: 0 };
  });
  const kept = new Set(scenes.map((s) => s.clip).filter(Boolean));
  const dropped = old.map((s) => s.clip).filter((c): c is string => !!c && !kept.has(c));
  return { scenes, dropped };
}
