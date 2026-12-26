import type { VideoPlayer } from 'expo-video';
import type { ComponentType } from 'react';
import type { Rect } from './frame';

/** One take to save, its scene's words and the part to use. */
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
