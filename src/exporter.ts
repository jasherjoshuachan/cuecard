// What each choice on the Save to Photos sheet saves, and what a second try may skip. Pure logic, no expo
// imports, so it can be unit tested.
import type { Scene } from './project';
import { clock } from './timing.ts'; // with .ts, so Node can run the tests

/** 'full': every take joined into one video. 'scene': the open scene's take. 'clips': every take on its own. */
export type ExportKind = 'full' | 'scene' | 'clips';

export type ExportRow = { kind: ExportKind; title: string; detail: string; length?: string; disabled?: boolean };

/** The three choices, with what each one saves and how long it runs. */
export function exportRows(scenes: Scene[], current: number): ExportRow[] {
  const takes = scenes.filter((s) => s.clip);
  const here = scenes[current]?.clip ? scenes[current] : undefined;
  // Takes from early versions have no stored length: no total then, rather than a wrong one.
  const total = takes.every((s) => s.duration) ? clock(takes.reduce((sum, s) => sum + (s.duration ?? 0), 0)) : undefined;
  const n = takes.length;
  const full = `${n === scenes.length ? 'All ' : ''}${n} scenes as one video`;
  return [
    { kind: 'full', title: 'Full video', detail: n === 1 ? '1 scene' : full, length: total },
    {
      kind: 'scene',
      title: 'This scene only',
      detail: here ? `Scene ${current + 1}` : `Scene ${current + 1} has no take yet`,
      length: here?.duration ? clock(here.duration) : undefined,
      disabled: !here,
    },
    { kind: 'clips', title: 'Separate clips', detail: n === 1 ? '1 clip' : `${n} clips, one per scene`, length: total },
  ];
}

/** Which scenes have no take and so are left out, or undefined when every scene has one. */
export function leftOutNote(scenes: Scene[]): string | undefined {
  const missing = scenes.flatMap((s, i) => (s.clip ? [] : [i + 1]));
  if (missing.length === 0) return undefined;
  const recorded = scenes.length - missing.length;
  const start = `${recorded} of ${scenes.length} scenes ${recorded === 1 ? 'is' : 'are'} recorded.`;
  if (missing.length === 1) return `${start} Scene ${missing[0]} is left out.`;
  if (missing.length > 4) return `${start} The other ${missing.length} are left out.`;
  return `${start} Scenes ${missing.slice(0, -1).join(', ')} and ${missing[missing.length - 1]} are left out.`;
}

/**
 * Saves every clip. `saved` lists the ones an earlier, failed try already put in Photos, so trying again adds
 * no copies. A finished export takes its own clips off it: exporting again on purpose saves everything again.
 */
export async function saveClips(clips: string[], saved: Set<string>, save: (clip: string) => Promise<unknown>): Promise<void> {
  for (const clip of clips) {
    if (saved.has(clip)) continue;
    await save(clip);
    saved.add(clip);
  }
  clips.forEach((clip) => saved.delete(clip));
}
