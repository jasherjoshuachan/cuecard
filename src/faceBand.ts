import type { Rect } from './frame';

/**
 * Where faces, hands and key props must stay on a vertical video so no platform's buttons,
 * captions or 4:5 / 3:4 feed crops cover them: y 285-1440 on 1080x1920.
 * Source: video-craft skill, "Focus zone for one vertical master on every platform" (22 Dec 2026).
 */
export const PORTRAIT_FOCUS = { top: 285 / 1920, bottom: 1440 / 1920 };

/** A band shorter than this share of the frame is too thin to frame a face in. */
const MIN_SHARE = 0.2;

/**
 * The face band, in screen points: the part of the recorded frame that is
 * 1. not covered by the cue card above or the record controls below (you can see your face there), and
 * 2. inside the platform focus zone (portrait only; landscape YouTube has no side buttons over faces).
 *
 * Like SceneCut's "clear band", it is the window you frame your face in, not a face-sized box.
 * If the cue card is so tall that the window gets too thin, the focus zone alone is used.
 */
export function faceBand(
  frame: Rect,
  clearTop: number,
  clearBottom: number,
  landscape: boolean,
): { top: number; bottom: number } {
  const zone = landscape ? { top: 0, bottom: 1 } : PORTRAIT_FOCUS;
  const zoneTop = frame.y + zone.top * frame.height;
  const zoneBottom = frame.y + zone.bottom * frame.height;
  const top = Math.max(zoneTop, clearTop);
  const bottom = Math.min(zoneBottom, clearBottom);
  if (bottom - top < MIN_SHARE * frame.height) return { top: zoneTop, bottom: zoneBottom };
  return { top, bottom };
}
