// Tokens from BRIEF.md section 4. Change them there first.
export const colors = {
  background: '#000000',
  surface: 'rgba(20,20,20,0.72)',
  /** Buttons on the black beside the video, where `surface` would not show. */
  control: '#2C2C2E',
  border: 'rgba(255,255,255,0.12)',
  text: '#FFFFFF',
  textSecondary: '#A1A1A6',
  textMuted: '#6E6E73',
  record: '#FF3B30',
  success: '#30D158',
  warning: '#FFD60A',
  guide: 'rgba(255,214,10,0.6)',
  guideDim: 'rgba(0,0,0,0.25)',
  scrim: 'rgba(0,0,0,0.6)',
} as const;

export const type = {
  script: { fontSize: 22, fontWeight: '600', lineHeight: 22 * 1.3 },
  header: { fontSize: 13, fontWeight: '600' },
  label: { fontSize: 12, fontWeight: '500' },
  timer: { fontSize: 15, fontWeight: '500', fontFamily: 'Menlo' },
} as const;

export const space = (n: number) => n * 8;
export const radius = { card: 14, video: 16, pill: 999 } as const;
export const touch = 44;
export const scriptSize = { min: 18, max: 32, default: 22 } as const;
