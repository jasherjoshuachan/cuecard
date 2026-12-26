import type { VideoPlayer } from 'expo-video';
import type { ComponentType } from 'react';
import type { ExportRow } from './exporter';
import type { Rect } from './frame';
import type { Scene } from './project';

/** One take to save. */
export type FinishTake = { uri: string; text: string; start?: number; end?: number };

export type FinishOverlayProps = { player: VideoPlayer; take: FinishTake; finish: string | undefined; frame: Rect };
export type FinishPanelProps = {
  take: FinishTake;
  finish: string | undefined;
  landscape: boolean;
  onChange: (finish: string) => void;
  onDone: () => void;
  /** Its size on screen, so the video can be placed beside it. */
  onSize: (size: { width: number; height: number }) => void;
};

export type VersionsBarProps = {
  scene: Scene;
  width: number;
  disabled: boolean;
  onChange: (scene: Scene) => void;
  /** Opens an empty card to type in; `save` turns the words into the changed scene. */
  onWrite: (save: (text: string) => Scene) => void;
};

/** What the add-on does with other versions of a scene (`others` in src/project.ts). */
export type Versions = {
  /** Under the cue card. */
  Bar: ComponentType<VersionsBarProps>;
  /** The scene without its open version. */
  remove: (scene: Scene) => Scene;
  /** What to record after this scene's open version, before the next scene, and its name. */
  next: (scene: Scene) => { scene: Scene; label: string } | undefined;
  /** The scenes of each full video. At least one. */
  videos: (scenes: Scene[]) => Scene[][];
  /** The save sheet's own rows and note, or undefined for the usual ones. */
  sheet: (scenes: Scene[], current: number) => { rows: ExportRow[]; note?: string } | undefined;
};

/**
 * An optional add-on that finishes videos as they are saved. It lives in modules/cuecard-pro, which is not part of
 * this repo: without it Cuecard builds and works the same, minus the row on the Save to Photos sheet.
 * `finish` is the user's stored choice; only the add-on knows what it means.
 */
export type Pro = {
  /** Its row on the Save to Photos sheet. */
  row: (finish: string | undefined) => { title: string; detail: string };
  /** True when this choice changes the videos. */
  changes: (finish: string | undefined) => boolean;
  /** Joins these takes into one finished video at `output` and returns its URI. */
  make: (takes: FinishTake[], output: string, finish: string | undefined) => Promise<string>;
  /** The share of the video's height the face must stay above, or undefined. */
  floor: (finish: string | undefined, landscape: boolean) => number | undefined;
  /** The choices, at the bottom of the screen, or at its right with the phone on its side. */
  Panel: ComponentType<FinishPanelProps>;
  /** Drawn over the take while it plays. */
  Overlay: ComponentType<FinishOverlayProps>;
  versions?: Versions;
};

function load(): Pro | null {
  try {
    // Metro leaves a missing module out of the bundle when its require is inside a try.
    return require('../modules/cuecard-pro').default;
  } catch {
    return null;
  }
}

export const pro = load();
