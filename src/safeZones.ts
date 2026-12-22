// Inset fractions from BRIEF.md section 4 (source: video-craft safe_zones.py, Aug 2026 estimates,
// unverified). Verify against real platform screenshots before release.
export type Insets = { top: number; bottom: number; left: number; right: number };

export type GuideId =
  | 'off'
  | 'all-portrait'
  | 'instagram-reels'
  | 'tiktok'
  | 'youtube-shorts'
  | 'linkedin'
  | 'youtube';

export const PORTRAIT: Record<string, { label: string; insets: Insets }> = {
  'instagram-reels': { label: 'Reels', insets: { top: 0.07, bottom: 0.22, left: 0.04, right: 0.14 } },
  tiktok: { label: 'TikTok', insets: { top: 0.07, bottom: 0.25, left: 0.04, right: 0.13 } },
  'youtube-shorts': { label: 'Shorts', insets: { top: 0.06, bottom: 0.17, left: 0.04, right: 0.11 } },
  linkedin: { label: 'LinkedIn', insets: { top: 0.04, bottom: 0.11, left: 0.03, right: 0.03 } },
};

export const LANDSCAPE: Record<string, { label: string; insets: Insets }> = {
  youtube: { label: 'YouTube', insets: { top: 0.04, bottom: 0.1, left: 0.03, right: 0.03 } },
};

/** The area every platform leaves free: the largest inset on each edge. */
export function intersect(list: Insets[]): Insets {
  return {
    top: Math.max(0, ...list.map((i) => i.top)),
    bottom: Math.max(0, ...list.map((i) => i.bottom)),
    left: Math.max(0, ...list.map((i) => i.left)),
    right: Math.max(0, ...list.map((i) => i.right)),
  };
}

/** Insets for a guide at the current orientation, or null when nothing should be drawn. */
export function insetsFor(guide: GuideId, landscape: boolean): Insets | null {
  if (guide === 'off') return null;
  if (landscape) return LANDSCAPE.youtube.insets; // only landscape platform in v1
  if (guide === 'all-portrait') return intersect(Object.values(PORTRAIT).map((p) => p.insets));
  return PORTRAIT[guide]?.insets ?? null;
}

export const GUIDE_OPTIONS: { id: GuideId; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'all-portrait', label: 'All' },
  ...Object.entries(PORTRAIT).map(([id, p]) => ({ id: id as GuideId, label: p.label })),
];
