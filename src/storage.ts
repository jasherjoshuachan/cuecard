// Rough recording sizes, on the high side so the warning comes early rather than late.
// iPhone figures (Apple's HEVC sizes plus a margin for H.264 and audio); Android phones are similar.
const MB_PER_MINUTE = {
  '1080p': { 30: 130, 60: 200 },
  '4K': { 30: 350, 60: 450 },
} as const;

/** Warn before recording when less than this many minutes fit at the chosen quality. */
export const LOW_STORAGE_MINUTES = 3;

/** Minutes of video that fit in `freeBytes` at this resolution and frame rate, rounded down. */
export function minutesLeft(freeBytes: number, resolution: '1080p' | '4K', fps: 30 | 60): number {
  if (!Number.isFinite(freeBytes) || freeBytes <= 0) return 0;
  return Math.floor(freeBytes / (MB_PER_MINUTE[resolution][fps] * 1024 * 1024));
}

/** The warning to show before recording, or null when there is room. */
export function lowStorageWarning(freeBytes: number, resolution: '1080p' | '4K', fps: 30 | 60): string | null {
  const min = minutesLeft(freeBytes, resolution, fps);
  if (min >= LOW_STORAGE_MINUTES) return null;
  const left = min < 1 ? 'less than a minute' : `about ${min} ${min === 1 ? 'minute' : 'minutes'}`;
  const tip = resolution === '4K' ? ' or switch to 1080p in Settings' : '';
  return `There is room for ${left} of ${resolution} ${fps} fps video. Free up space on the phone${tip}.`;
}
