// Saved scripts. Pure logic, kept free of expo imports so it can be unit tested.
import { clipsIn, mapVersions, type Scene } from './project.ts';
import { type Look, validLook } from './look.ts'; // with .ts, so Node can run the tests
import type { Trim } from './trim';

/** One saved script with its own scenes, takes, place and text size. */
export type Script = {
  id: string;
  title: string;
  scenes: Scene[];
  current: number;
  textSize: number;
  updated: number;
  /** Brightness, colour and focus saved at the first take while "Same look in every scene" is on. */
  look?: Look;
};

/** A finished take the user has not kept or retaken yet. `clip` is a file name in the clips folder. */
export type Waiting = { clip: string; script: string; scene: number; duration: number; trim?: Trim };

export type Library<S> = { active: string; scripts: Script[]; settings: S; waiting?: Waiting };

/** The single-script save from before saved scripts existed. */
export type LegacyProject<S> = { scenes: Scene[]; current: number; settings: S & { scriptSize?: number } };

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** The title to show: the one typed, else the first words of the script, else "Untitled script". */
export function titleFor(s: Pick<Script, 'title' | 'scenes'>): string {
  if (s.title.trim()) return s.title.trim();
  const first = s.scenes[0]?.text.replace(/\s+/g, ' ').trim() ?? '';
  if (!first) return 'Untitled script';
  const words = first.split(' ');
  return words.length > 6 ? `${words.slice(0, 6).join(' ')}…` : first;
}

/** A copy of a script's words and text size, without its takes, placed right after it as the newest. */
export function duplicateScript<S>(lib: Library<S>, id: string, copyId: string, now: number): Library<S> {
  const src = lib.scripts.find((s) => s.id === id);
  if (!src) return lib;
  const copy: Script = {
    id: copyId,
    title: `${titleFor(src)} (copy)`,
    scenes: src.scenes.map(({ text, others, at }) => mapVersions({ text, takes: 0, ...(others && { others, at }) }, (v) => ({ text: v.text, takes: 0 }))),
    current: 0,
    textSize: src.textSize,
    updated: now,
  };
  return { ...lib, scripts: [...lib.scripts, copy] };
}

export function activeScript<S>(lib: Library<S>): Script | undefined {
  return lib.scripts.find((s) => s.id === lib.active);
}

/** Wraps the old single-script save as the first saved script, keeping its takes and text size. */
export function fromLegacy<S>(
  p: LegacyProject<S>,
  defaultSize: number,
  id: string,
  now: number,
): Library<Omit<S, 'scriptSize'>> {
  const { scriptSize, ...settings } = p.settings;
  const scripts: Script[] =
    p.scenes.length === 0
      ? []
      : [{ id, title: '', scenes: p.scenes, current: p.current, textSize: scriptSize ?? defaultSize, updated: now }];
  return { active: scripts[0]?.id ?? '', scripts, settings };
}

/** Repairs a loaded library: a valid active id, in-range scene positions, a usable saved look. */
export function normalize<S>(lib: Library<S>): Library<S> {
  const scripts = lib.scripts.map(({ look, ...s }) => {
    const ok = validLook(look);
    return {
      ...s,
      current: Math.min(Math.max(0, s.current), Math.max(0, s.scenes.length - 1)),
      ...(ok ? { look: ok } : {}),
    };
  });
  const active = scripts.some((s) => s.id === lib.active) ? lib.active : (newest(scripts)?.id ?? '');
  return { ...lib, scripts, active };
}

/**
 * After a restart, opens the scene whose take is still waiting for Keep or Retake.
 * Forgets the take when its file, script or scene is gone.
 */
export function restoreWaiting<S>(lib: Library<S>, exists: (clip: string) => boolean): Library<S> {
  const { waiting: w, ...rest } = lib;
  if (!w) return rest;
  const scene = lib.scripts.find((s) => s.id === w.script)?.scenes[w.scene];
  // Already kept: the app died between the two, so there is nothing left to ask.
  if (!scene || scene.clip === w.clip || !exists(w.clip)) return rest;
  return {
    ...lib,
    active: w.script,
    scripts: lib.scripts.map((s) => (s.id === w.script ? { ...s, current: w.scene } : s)),
  };
}

/** Removes a script. Returns the new library and the clip names to delete. */
export function removeScript<S>(lib: Library<S>, id: string): { lib: Library<S>; dropped: string[] } {
  const gone = lib.scripts.find((s) => s.id === id);
  const scripts = lib.scripts.filter((s) => s.id !== id);
  const active = lib.active === id ? (newest(scripts)?.id ?? '') : lib.active;
  const dropped = gone ? gone.scenes.flatMap(clipsIn) : [];
  return { lib: { ...lib, scripts, active }, dropped };
}

/** Newest first, for the list. */
export const byRecent = (scripts: Script[]) => [...scripts].sort((a, b) => b.updated - a.updated);

const newest = (scripts: Script[]) => byRecent(scripts)[0];
