// Brightness steps. Pure logic, no React Native imports, so it can be unit tested.

/**
 * How much one tap changes the brightness. iPhone takes stops, so half a stop. Android counts the camera's
 * own whole steps and drops any fraction, so a half step there would do nothing.
 */
export const exposureStep = (os: string) => (os === 'android' ? 1 : 0.5);

/** Rounds to a whole number of steps and keeps it inside what the camera allows. */
export function clampExposure(value: number, range: { min: number; max: number }, step: number): number {
  return Math.min(range.max, Math.max(range.min, Math.round(value / step) * step));
}

/** "+1.5" in stops on iPhone, "+2" in steps on Android. */
export function exposureLabel(value: number, step: number): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(step < 1 ? 1 : 0)}`;
}
