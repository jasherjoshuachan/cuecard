import { Directory, File, Paths } from 'expo-file-system';

export type SceneStatus = 'empty' | 'recorded';
export type Scene = { text: string; clip?: string; takes: number };
export type Resolution = '1080p' | '4K';
export type Settings = {
  resolution: Resolution;
  fps: 30 | 60;
  guide: import('./safeZones').GuideId;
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
const projectFile = new File(root, 'project.json');

function ensureDirs() {
  for (const d of [root, clipsDir, exportDir]) if (!d.exists) d.create({ intermediates: true });
}

export function loadProject(): Project | null {
  try {
    if (!projectFile.exists) return null;
    const p = JSON.parse(projectFile.textSync()) as Project;
    // Drop clip references whose file has gone (e.g. the OS cleared storage).
    p.scenes = p.scenes.map((s) => (s.clip && !new File(s.clip).exists ? { ...s, clip: undefined } : s));
    p.settings = { ...DEFAULT_SETTINGS, ...p.settings };
    return p;
  } catch {
    return null;
  }
}

export function saveProject(p: Project) {
  ensureDirs();
  projectFile.write(JSON.stringify(p));
}

/** Moves a finished recording into the clips folder as the new take for a scene. */
export function keepTake(recordedPath: string, sceneIndex: number, takeNumber: number): string {
  ensureDirs();
  const src = new File(recordedPath.startsWith('file://') ? recordedPath : `file://${recordedPath}`);
  const dest = new File(clipsDir, `scene-${sceneIndex + 1}-take-${takeNumber}.mp4`);
  if (dest.exists) dest.delete();
  src.move(dest);
  return dest.uri;
}

export function deleteFile(uri: string | undefined) {
  if (!uri) return;
  try {
    const f = new File(uri.startsWith('file://') ? uri : `file://${uri}`);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}

/** Removes every clip and export: used when a new script replaces the project. */
export function clearMedia() {
  for (const d of [clipsDir, exportDir]) if (d.exists) d.delete();
  ensureDirs();
}

export function joinedOutputUri(): string {
  ensureDirs();
  return new File(exportDir, `cuecard-${Date.now()}.mp4`).uri;
}
