// What each choice on the Save to Photos sheet saves, and what a second try may skip. Pure logic, no expo
// imports, so it can be unit tested.
import type { Scene } from './project';
import { clock } from './timing.ts'; // with .ts, so Node can run the tests
import { takeSeconds, type Trim } from './trim.ts';

/** 'full': every take joined into one video. 'scene': the open scene's take. 'clips': every take on its own. */
export type ExportKind = 'full' | 'scene' | 'clips';

/** One take to save: its file name and the part to use. With a `finish` (src/pro.ts), that and the scene's words too. */
export type Take = { clip: string; trim?: Trim; finish?: string; text?: string };

/** The scenes' takes, in order. */
export const takesOf = (scenes: Scene[], finish?: string): Take[] =>
  scenes.flatMap(({ clip, trim, text }) => (clip ? [{ clip, trim, ...(finish !== undefined && { finish, text }) }] : []));

export type ExportRow = { kind: ExportKind; title: string; detail: string; length?: string; disabled?: boolean };

/** The three choices, with what each one saves and how long it runs. */
export function exportRows(scenes: Scene[], current: number): ExportRow[] {
  const takes = scenes.filter((s) => s.clip);
  const here = scenes[current]?.clip ? scenes[current] : undefined;
  // Takes from early versions have no stored length: no total then, rather than a wrong one.
  const total = takes.every(takeSeconds) ? clock(takes.reduce((sum, s) => sum + (takeSeconds(s) ?? 0), 0)) : undefined;
  const hereSeconds = here && takeSeconds(here);
  const n = takes.length;
  const full = `${n === scenes.length ? 'All ' : ''}${n} scenes as one video`;
  return [
    { kind: 'full', title: 'Full video', detail: n === 1 ? '1 scene' : full, length: total },
    {
      kind: 'scene',
      title: 'This scene only',
      detail: here ? `Scene ${current + 1}` : `Scene ${current + 1} has no take yet`,
      length: hereSeconds ? clock(hereSeconds) : undefined,
      disabled: !here,
    },
    { kind: 'clips', title: 'Separate clips', detail: n === 1 ? '1 clip' : `${n} clips, one per scene`, length: total },
  ];
}

/** What the panel after a save says was saved: the row the user tapped, with its length. */
export function savedRow(scenes: Scene[], current: number, kind: ExportKind): { title: string; detail: string } {
  const { title, detail, length } = exportRows(scenes, current).find((r) => r.kind === kind)!;
  return { title, detail: length ? `${detail}, ${length}` : detail };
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

/** Names a take, its trim and its finish, so a take changed after a failed try is saved again. */
const keyOf = ({ clip, trim, finish, text }: Take) =>
  [clip, trim && `${trim.start}-${trim.end}`, finish !== undefined && `${finish}: ${text}`].filter(Boolean).join(' ');

/** True when a failed try already put some of these takes in Photos. */
export const someSaved = (takes: Take[], saved: Map<string, string>) => takes.some((t) => saved.has(keyOf(t)));

/**
 * Saves every take and returns where to share each one from, in order. `save` puts a take in Photos and says
 * where. `saved` holds the ones an earlier, failed try already put there, so trying again adds no copies:
 * `again` says where to share those from, given where it was. A finished export takes its own takes off it:
 * exporting again on purpose saves everything again.
 */
export async function saveClips(
  takes: Take[],
  saved: Map<string, string>,
  save: (take: Take) => Promise<string>,
  again: (take: Take, was: string) => Promise<string>,
): Promise<string[]> {
  const uris: string[] = [];
  for (const take of takes) {
    const was = saved.get(keyOf(take));
    const uri = was === undefined ? await save(take) : await again(take, was);
    if (was === undefined) saved.set(keyOf(take), uri);
    uris.push(uri);
  }
  // Whatever the trim was: a take saved whole by the failed try, then trimmed, leaves nothing behind.
  for (const key of [...saved.keys()]) if (takes.some(({ clip }) => key === clip || key.startsWith(`${clip} `))) saved.delete(key);
  return uris;
}
