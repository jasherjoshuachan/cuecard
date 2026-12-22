import { Directory, File, Paths } from 'expo-file-system';
import { readAtomic, saveAtomic } from './atomicSave';
import { clipName } from './project';
import type { GuideId } from './safeZones';

export { clipName, planScript } from './project';

// Note: in expo-file-system 58, move() and write() are async. Everything here uses the *Sync
// versions so a step finishes (or throws) before the next one runs.

export type { Scene } from './project';
import type { Scene } from './project';
export type Resolution = '1080p' | '4K';
export type Settings = {
  resolution: Resolution;
  fps: 30 | 60;
  guide: GuideId;
  faceBand: boolean;
  scriptSize: number;
  mirrorText: boolean;
};
export type Project = { scenes: Scene[]; current: number; settings: Settings };

export const DEFAULT_SETTINGS: Settings = {
  resolution: '4K',
  fps: 60,
  guide: 'all-portrait',
  faceBand: true,
  scriptSize: 22,
  mirrorText: false,
};

const root = new Directory(Paths.document, 'cuecard');
const clipsDir = new Directory(root, 'clips');
const exportDir = new Directory(root, 'export');
// A fresh File object every time: moveSync rewrites the moved object's uri (see atomicSave.ts).
const projectFiles = (name: 'real' | 'tmp') =>
  new File(root, name === 'real' ? 'project.json' : 'project.json.tmp');

function ensureDirs() {
  for (const d of [root, clipsDir, exportDir]) if (!d.exists) d.create({ intermediates: true });
}

const asFile = (pathOrUri: string) => new File(pathOrUri.includes('://') ? pathOrUri : `file://${pathOrUri}`);

/** Full URI of a scene's clip, for playback, export and joining. */
export const clipUri = (name: string) => new File(clipsDir, clipName(name)).uri;

/** A file URI for a just-recorded take, which the recorder hands back as a plain path. */
export const fileUri = (pathOrUri: string) => asFile(pathOrUri).uri;

export function loadProject(): Project | null {
  try {
    const text = readAtomic(projectFiles);
    if (text === null) return null;
    const p = JSON.parse(text) as Project;
    p.scenes = p.scenes.map((s) => {
      if (!s.clip) return s;
      const name = clipName(s.clip);
      return new File(clipsDir, name).exists ? { ...s, clip: name } : { ...s, clip: undefined };
    });
    p.settings = { ...DEFAULT_SETTINGS, ...p.settings };
    p.current = Math.min(Math.max(0, p.current), Math.max(0, p.scenes.length - 1));
    return p;
  } catch {
    return null;
  }
}

/**
 * Writes to a temp file, then swaps it in, so a crash mid-write never leaves a broken project.
 * Never throws: a failed save must not take the recorder down. Returns false when it failed.
 */
export function saveProject(p: Project): boolean {
  try {
    ensureDirs();
    saveAtomic(projectFiles, JSON.stringify(p));
    return true;
  } catch (e) {
    console.warn('Cuecard: could not save the project', e);
    return false;
  }
}

/**
 * Moves a finished recording into the clips folder and returns its file name.
 * Throws if the move fails, so the caller never deletes the old take for a new one that isn't there.
 */
export function keepTake(recordedPath: string, sceneIndex: number, takeNumber: number): string {
  ensureDirs();
  const name = `scene-${sceneIndex + 1}-take-${takeNumber}-${Date.now()}.mp4`;
  asFile(recordedPath).moveSync(new File(clipsDir, name), { overwrite: true });
  if (!new File(clipsDir, name).exists) throw new Error('The new take could not be saved.');
  return name;
}

export function deleteClip(name: string | undefined) {
  if (name) deletePath(clipUri(name));
}

export function deletePath(pathOrUri: string | undefined) {
  if (!pathOrUri) return;
  try {
    const f = asFile(pathOrUri);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}

/** True when a recording left a non-empty file behind (used to keep a take after an error). */
export function hasFootage(pathOrUri: string | undefined): boolean {
  if (!pathOrUri) return false;
  try {
    const f = asFile(pathOrUri);
    return f.exists && (f.size ?? 0) > 0;
  } catch {
    return false;
  }
}

export function joinedOutputUri(): string {
  ensureDirs();
  return new File(exportDir, `cuecard-${Date.now()}.mp4`).uri;
}
