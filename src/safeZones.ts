// Inset fractions from BRIEF.md section 4. TikTok, Reels and Shorts come from each platform's own ad safe-zone
// guide (Dec 2026 check); LinkedIn and landscape YouTube are still the Aug 2026 estimates.
/**
 * step: from `from` (a fraction of the height) down to the bottom inset, the right inset grows to `right`.
 * TikTok's like, comment and share buttons sit in that lower right column.
 */
export type Insets = {
  top: number;
  bottom: number;
  left: number;
  right: number;
  step?: { from: number; right: number };
};

export type GuideId =
  | 'off'
  | 'all-portrait'
  | 'instagram-reels'
  | 'tiktok'
  | 'youtube-shorts'
  | 'linkedin'
  | 'youtube';

export const PORTRAIT: Record<string, { label: string; insets: Insets }> = {
  // Meta's Reels ad guidance: top 14%, bottom 35%, 6% each side.
  'instagram-reels': { label: 'Reels', insets: { top: 0.14, bottom: 0.35, left: 0.06, right: 0.06 } },
  // TikTok's In-Feed safe-zone file (Apr 2025), 720x1280: top 160, bottom 440, sides 80, and a button column
  // 120 wide over the lower 720.
  tiktok: {
    label: 'TikTok',
    insets: { top: 0.125, bottom: 0.3438, left: 0.1111, right: 0.1111, step: { from: 0.4375, right: 0.2778 } },
  },
  // Google's vertical safe-zone overlay, 1080x1920: top 288, bottom 672, left 48, right 192.
  'youtube-shorts': { label: 'Shorts', insets: { top: 0.15, bottom: 0.35, left: 0.0444, right: 0.1778 } },
  linkedin: { label: 'LinkedIn', insets: { top: 0.04, bottom: 0.11, left: 0.03, right: 0.03 } },
};

export const LANDSCAPE: Record<string, { label: string; insets: Insets }> = {
  youtube: { label: 'YouTube', insets: { top: 0.04, bottom: 0.1, left: 0.03, right: 0.03 } },
};

/** The area every platform leaves free: the largest inset on each edge, and the highest, widest step. */
export function intersect(list: Insets[]): Insets {
  const out: Insets = {
    top: Math.max(0, ...list.map((i) => i.top)),
    bottom: Math.max(0, ...list.map((i) => i.bottom)),
    left: Math.max(0, ...list.map((i) => i.left)),
    right: Math.max(0, ...list.map((i) => i.right)),
  };
  const steps = list.flatMap((i) => (i.step ? [i.step] : []));
  const stepRight = Math.max(0, ...steps.map((s) => s.right));
  // A step no wider than the plain right inset changes nothing.
  if (steps.length && stepRight > out.right) {
    out.step = { from: Math.max(out.top, Math.min(...steps.map((s) => s.from))), right: stepRight };
  }
  return out;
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
