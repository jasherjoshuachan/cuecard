// What to say in Settings when the camera records less than the user picked. Pure logic, so it can be unit tested.

const LINES = { '1080p': 1080, '4K': 2160 } as const;

/** What the camera is really set to. Undefined while it is still starting. */
export type Capture = { size?: { width: number; height: number }; fps?: number };
type Chosen = { resolution: keyof typeof LINES; fps: number };

/** Under Resolution, for example "This camera records 1080p at 60 fps". Undefined when the choice is met. */
export function resolutionNote(chosen: Chosen, maxFps: number, { size, fps }: Capture): string | undefined {
  if (!size) return undefined;
  // The picture may be reported in either orientation; the short side is the "p" number.
  const lines = Math.min(size.width, size.height);
  if (lines >= LINES[chosen.resolution]) return undefined;
  // The camera puts frame rate first, so a lower one may bring the resolution back: name it.
  const at = chosen.fps === 60 && Math.round(fps ?? maxFps) >= 60 ? ' at 60 fps' : '';
  return `This camera records ${lines}p${at}`;
}

/** Under Frame rate. Undefined when the choice is met. */
export function fpsNote(chosen: Chosen, maxFps: number, { fps }: Capture): string | undefined {
  if (maxFps < 60) return 'This camera tops out at 30 fps';
  if (fps !== undefined && Math.round(fps) < chosen.fps) return `This camera records ${Math.round(fps)} fps`;
  return undefined;
}
