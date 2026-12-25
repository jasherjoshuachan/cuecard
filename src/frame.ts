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

/** Sizes of the portrait camera layout (BRIEF.md section 4), in points. */
export const HEADER = 44;
export const RECORD = 72;
const HEADER_GAP = 4;
const RECORD_GAP = 12;
const RECORD_BOTTOM = 8;
const MIN_EDGE = 16;

export type CameraLayout = {
  frame: Rect;
  /** The video sits between the header and the record button. Otherwise it fills the screen, under them. */
  between: boolean;
  /** Side edge shared by the header, the video and the buttons. */
  edge: number;
  /** Space between the bottom of the screen and the record button. */
  buttonBottom: number;
  /** Space between the video and the record button, when `between`. */
  buttonGap: number;
};

/**
 * Where the video and the buttons go. In portrait the video sits between the header and the record button, so
 * neither row crosses its edge. Where a full-width video already runs behind both rows (16:9 phones), or with
 * the phone on its side, the buttons stay over it.
 */
export function cameraLayout(screenW: number, screenH: number, safe: { top: number; bottom: number }): CameraLayout {
  const full = videoFrame(screenW, screenH);
  const covers = full.y <= safe.top && full.y + full.height >= screenH - safe.bottom - RECORD_BOTTOM;
  if (screenW > screenH || covers) {
    return { frame: full, between: false, edge: MIN_EDGE, buttonBottom: safe.bottom + 12, buttonGap: 0 };
  }
  const buttonBottom = safe.bottom + RECORD_BOTTOM;
  const buttonTop = screenH - buttonBottom - RECORD;
  const y = safe.top + HEADER + HEADER_GAP;
  const width = Math.min(screenW, (buttonTop - RECORD_GAP - y) * (9 / 16));
  const height = width * (16 / 9);
  const x = (screenW - width) / 2;
  return { frame: { x, y, width, height }, between: true, edge: Math.max(x, MIN_EDGE), buttonBottom, buttonGap: buttonTop - y - height };
}
