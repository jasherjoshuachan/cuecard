import { Directory, File, Paths } from 'expo-file-system';
import { readAtomic, saveAtomic } from './atomicSave';
import { fromLegacy, type LegacyProject, type Library, newId, normalize, restoreWaiting } from './library';
import { clipName, mapVersions } from './project';
import type { GuideId } from './safeZones';
import { scriptSize } from './theme';
import { uiTest, uiTestKeep } from './testMode';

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
  mirrorText: boolean;
  /** Seconds of 3-2-1 before recording starts; 0 is off. */
  countdown: 0 | 3;
  /** Locks brightness, colour and focus at a script's first take and keeps them for its other scenes. */
  sameLook: boolean;
  /** Brightness (exposure bias): stops on iPhone, camera steps on Android. */
  exposure: number;
  /** The add-on's stored choice (src/pro.ts). */
  finish?: string;
};
export type { Script } from './library';
export type Scripts = Library<Settings>;

export const DEFAULT_SETTINGS: Settings = {
  resolution: '4K',
  fps: 60,
  guide: 'all-portrait',
  faceBand: true,
  mirrorText: false,
  countdown: 0,
  sameLook: false,
  exposure: 0,
};

// The iPhone UI tests get their own folder, emptied on every launch (src/testMode.ts).
const root = new Directory(Paths.document, uiTest ? 'cuecard-uitest' : 'cuecard');
if (uiTest && !uiTestKeep && root.exists) root.delete();
const clipsDir = new Directory(root, 'clips');
const exportDir = new Directory(root, 'export');
// A fresh File object every time: moveSync rewrites the moved object's uri (see atomicSave.ts).
const fileSet = (base: string) => (name: 'real' | 'tmp') => new File(root, name === 'real' ? base : `${base}.tmp`);
const libraryFiles = fileSet('library.json');
// The single-script save from before saved scripts. Read once to migrate, never written or deleted.
const legacyFiles = fileSet('project.json');

function ensureDirs() {
  for (const d of [root, clipsDir, exportDir]) if (!d.exists) d.create({ intermediates: true });
}

const asFile = (pathOrUri: string) => new File(pathOrUri.includes('://') ? pathOrUri : `file://${pathOrUri}`);

/** Full URI of a scene's clip, for playback, export and joining. */
export const clipUri = (name: string) => new File(clipsDir, clipName(name)).uri;

/** A file URI for a just-recorded take, which the recorder hands back as a plain path. */
export const fileUri = (pathOrUri: string) => asFile(pathOrUri).uri;

/** Loads the saved scripts, migrating the old single-script save on first run. */
export function loadLibrary(): Scripts {
  const empty: Scripts = { active: '', scripts: [], settings: DEFAULT_SETTINGS };
  try {
    let lib: Scripts;
    const text = readAtomic(libraryFiles);
    if (text !== null) {
      lib = JSON.parse(text) as Scripts;
    } else {
      const old = readAtomic(legacyFiles);
      if (old === null) return empty;
      lib = fromLegacy(JSON.parse(old) as LegacyProject<Settings>, scriptSize.default, newId(), Date.now());
    }
    lib.settings = { ...DEFAULT_SETTINGS, ...lib.settings };
    lib.scripts = lib.scripts.map((sc) => ({
      ...sc,
      scenes: sc.scenes.map((scene) =>
        mapVersions(scene, (s) => {
          if (!s.clip) return s;
          const name = clipName(s.clip);
          return new File(clipsDir, name).exists ? { ...s, clip: name } : { ...s, clip: undefined };
        }),
      ),
    }));
    return restoreWaiting(normalize(lib), (name) => new File(clipsDir, clipName(name)).exists);
  } catch (e) {
    // Never let the empty library overwrite a save we failed to read: set the file aside first.
    console.warn('Cuecard: could not read saved scripts', e);
    try {
      for (const name of ['real', 'tmp'] as const) {
        const f = libraryFiles(name);
        if (f.exists) f.moveSync(new File(root, `library-unreadable-${Date.now()}-${name}.json`), { overwrite: true });
      }
    } catch {
      // nothing more we can do
    }
    return empty;
  }
}

/**
 * Writes to a temp file, then swaps it in, so a crash mid-write never leaves a broken save.
 * Never throws: a failed save must not take the recorder down. Returns false when it failed.
 */
export function saveLibrary(lib: Scripts): boolean {
  try {
    ensureDirs();
    saveAtomic(libraryFiles, JSON.stringify(lib));
    return true;
  } catch (e) {
    console.warn('Cuecard: could not save scripts', e);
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

/** Deletes joined, trimmed or copied videos left in the app after an export: Photos has its own copy, or the export failed. */
export function clearExports() {
  try {
    if (exportDir.exists) for (const f of exportDir.list()) f.delete();
  } catch (e) {
    console.warn('Cuecard: could not clear old exports', e);
  }
}

export function joinedOutputUri(): string {
  ensureDirs();
  return new File(exportDir, `cuecard-${Date.now()}.mp4`).uri;
}

/** Copies a take next to the joined videos, so it can be shared while the take itself is replaced or deleted. */
export function copyForExport(name: string): string {
  ensureDirs();
  const copy = new File(exportDir, clipName(name));
  new File(clipsDir, clipName(name)).copySync(copy, { overwrite: true });
  return copy.uri;
}
