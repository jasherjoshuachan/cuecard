export type Rect = { x: number; y: number; width: number; height: number };

/**
 * Where the recorded frame sits on screen with the preview in `contain` mode:
 * 9:16 in portrait, 16:9 in landscape, as large as fits, centred.
 */
export function videoFrame(screenW: number, screenH: number): Rect {
  const landscape = screenW > screenH;
  const aspect = landscape ? 16 / 9 : 9 / 16; // width / height
  let width = screenW;
  let height = width / aspect;
  if (height > screenH) {
    height = screenH;
    width = height * aspect;
  }
  return { x: (screenW - width) / 2, y: (screenH - height) / 2, width, height };
}
