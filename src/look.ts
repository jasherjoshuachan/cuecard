// "Same look in every scene": the brightness, colour and focus saved at a script's first take.
// Pure logic, no React Native imports, so it can be unit tested.

export type Camera = 'front' | 'back';

/** What the camera was set to, read back after locking. `lens` is missing where focus can't be locked. */
export type Look = {
  camera: Camera;
  /** Exposure time in seconds and ISO. */
  duration: number;
  iso: number;
  gains: { redGain: number; greenGain: number; blueGain: number };
  lens?: number;
};

/** What the camera can lock, from the device. Locking focus where it can't crashes on iPhone. */
export type Locks = { exposure: boolean; whiteBalance: boolean; focus: boolean };

/** The saved look to put back on this camera, or null. A look belongs to the camera it was taken on. */
export function lookToApply(on: boolean, look: Look | undefined, camera: Camera): Look | null {
  return on && look && look.camera === camera ? look : null;
}

/** True when this take should save a new look: the setting is on and none fits this camera. */
export function shouldTakeLook(on: boolean, look: Look | undefined, camera: Camera, locks: Locks): boolean {
  return on && (locks.exposure || locks.whiteBalance) && !lookToApply(on, look, camera);
}

/** Checks a look read from disk, so a broken file can't send nonsense to the camera. */
export function validLook(x: unknown): Look | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const l = x as Record<string, unknown>;
  const g = l.gains as Record<string, unknown> | undefined;
  const pos = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
  if (l.camera !== 'front' && l.camera !== 'back') return undefined;
  if (!pos(l.duration) || !pos(l.iso) || !g || !pos(g.redGain) || !pos(g.greenGain) || !pos(g.blueGain)) return undefined;
  const lens = typeof l.lens === 'number' && l.lens >= 0 && l.lens <= 1 ? l.lens : undefined;
  return {
    camera: l.camera,
    duration: l.duration as number,
    iso: l.iso as number,
    gains: { redGain: g.redGain as number, greenGain: g.greenGain as number, blueGain: g.blueGain as number },
    ...(lens === undefined ? {} : { lens }),
  };
}

/** What the camera accepts right now; it changes with resolution and frame rate. */
export type LookRange = { minDuration: number; maxDuration: number; minISO: number; maxISO: number; maxGain: number };

const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Pulls a saved look inside the camera's current range, so a look saved at 30 fps still applies at 60 fps
 * (a 60 fps frame allows a shorter exposure, so ISO goes up to keep the brightness). The camera refuses values
 * outside it.
 */
export function fitLook(look: Look, r: LookRange): Look {
  const gain = (g: number) => within(g, 1, r.maxGain);
  // Brightness is exposure time times ISO: when one has to give, the other makes up for it as far as it can.
  const light = look.duration * look.iso;
  const iso = within(light / within(look.duration, r.minDuration, r.maxDuration), r.minISO, r.maxISO);
  const duration = within(light / iso, r.minDuration, r.maxDuration);
  return {
    ...look,
    duration,
    iso,
    gains: { redGain: gain(look.gains.redGain), greenGain: gain(look.gains.greenGain), blueGain: gain(look.gains.blueGain) },
  };
}

/**
 * A locked look made brighter or darker by `stops` (iPhone exposure bias is in stops). A locked camera
 * ignores exposure bias, so the brightness buttons change the look itself: each stop doubles or halves
 * the ISO. fitLook keeps it inside what the camera accepts when it is applied.
 */
export function brighten(look: Look, stops: number): Look {
  return stops === 0 ? look : { ...look, iso: look.iso * 2 ** stops };
}

/**
 * The longest exposure a locked look may use: the format's own limit, but never more than one frame. A
 * longer locked exposure makes the camera drop its frame rate to fit it (Apple's activeVideoMaxFrameDuration).
 */
export function longestExposure(formatMax: number, fps: number): number {
  return fps > 0 ? Math.min(formatMax, 1 / fps) : formatMax;
}
