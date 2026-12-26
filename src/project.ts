import type { Trim } from './trim';

/** `clip` is a file name inside the clips folder, never a full path: iOS can move the app folder. */
/** `duration` is the kept take's full length in seconds, from the recording timer; `trim` is the part to use. */
type Version = { text: string; clip?: string; takes: number; duration?: number; trim?: Trim };

/**
 * `others` are versions of the scene the add-on (src/pro.ts) set aside, and `at` is where the open one, held in the
 * scene itself, belongs among them. Cuecard only looks after them: their takes last as long as the scene does.
 */
export type Scene = Version & { others?: Version[]; at?: number };

const others = ({ others: o, at }: Scene) => (o ? { others: o, at } : {});

/** Every take a scene holds, also those of its other versions. */
export const clipsIn = (scene: Pick<Scene, 'clip' | 'others'>): string[] =>
  [scene, ...(scene.others ?? [])].flatMap(({ clip }) => (clip ? [clip] : []));

/** Changes a scene and its other versions the same way. */
export const mapVersions = (scene: Scene, change: (v: Version) => Version): Scene => ({
  ...scene,
  ...change(scene),
  ...(scene.others && { others: scene.others.map(change) }),
});

/** Older saves stored a full path; keep only the file name. */
export const clipName = (stored: string) => stored.split('/').pop() ?? stored;

/**
 * Pairs each new text with the old scene it came from (its index, or -1), keeping the scenes in order: the
 * longest run of unchanged scenes wins, then the pairing that keeps more takes, then the one that moves fewer.
 */
function pairInOrder(old: Scene[], texts: string[]): number[] {
  const unit = old.length + 1;
  const worth = (i: number, j: number) => unit * unit + (clipsIn(old[i]).length ? unit : 0) + (i === j ? 1 : 0);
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
 * A scene whose words changed in place keeps its other versions, and opens the one that has the new words. When it is
 * not clear which scene it became, its versions are dropped too.
 * Returns the new scenes, the takes that would be dropped (changed or removed scenes), and `lost`: how many other
 * versions without a take would go. The pasted text never shows those words, so the user is asked first.
 */
export function planScript(old: Scene[], texts: string[]): { scenes: Scene[]; dropped: string[]; lost: number } {
  const from = pairInOrder(old, texts);
  const used = new Set(from);
  const cameFrom = texts.map((text, i) => {
    const at = from[i] >= 0 ? from[i] : old.findIndex((s, j) => s.text === text && !used.has(j));
    used.add(at);
    return at;
  });
  // Reworded in place: as many scenes as before, or the same ones (or none at all) right before and after it.
  const [first, last] = [-1, old.length];
  const near = (i: number) => (i < 0 ? first : i >= texts.length ? last : cameFrom[i] < 0 ? NaN : cameFrom[i]);
  const scenes = texts.map((text, i): Scene => {
    if (cameFrom[i] >= 0) return { ...old[cameFrom[i]] };
    const same = texts.length === old.length;
    const at = same ? i : near(i - 1) + 1;
    return (same || near(i + 1) === at + 1) && old[at].others && !used.has(at) ? reword(old[at], text) : { text, takes: 0 };
  });
  const kept = new Set(scenes.flatMap(clipsIn));
  const dropped = old.flatMap(clipsIn).filter((c) => !kept.has(c));
  const words = new Set(scenes.flatMap(versionsOf).map((v) => v.text));
  const lost = old.flatMap((s) => s.others ?? []).filter((v) => !v.clip && !words.has(v.text)).length;
  return { scenes, dropped, lost };
}

/** A scene with other versions, given new words: opens the version that has them, or puts them in the open one. */
function reword(scene: Scene, text: string): Scene {
  const all = versionsOf(scene);
  const at = all.findIndex((v) => v.text === text);
  return at < 0 ? { text, takes: 0, ...others(scene) } : openVersion(all, at);
}

/** All versions of a scene in order, the open one in its place. */
export function versionsOf({ others: o = [], at = 0, ...open }: Scene): Version[] {
  return [...o.slice(0, at), open, ...o.slice(at)];
}

/** The scene with one of its versions open. One version alone is a plain scene. */
export const openVersion = (all: Version[], at: number): Scene =>
  all.length < 2 ? { ...all[0] } : { ...all[at], others: all.filter((_, i) => i !== at), at };

/**
 * The one scene that can have other versions: the one that has them, wherever it went when the script was edited,
 * else the first. Never two, or a full video could not hold every take.
 */
export const versionedScene = (scenes: Scene[]) => Math.max(0, scenes.findIndex((s) => s.others));

/** True when two texts differ only in spaces or line breaks, so a take of one still fits the other. */
export const sameWords = (a: string, b: string) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();

/** Changes one scene's words and nothing else. Without `keepTake` the scene is unrecorded again. */
export function editScene(scenes: Scene[], index: number, text: string, keepTake: boolean): Scene[] {
  return scenes.map((s, i) => (i !== index ? s : keepTake ? { ...s, text } : { text, takes: 0, ...others(s) }));
}
