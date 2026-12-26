export type Rect = { x: number; y: number; width: number; height: number };

/**
 * Where the recorded frame sits when it may use the whole screen:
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
/** The trim box, upright: the filmstrip with Cancel and Save under it. */
export const TRIM_BOX = 126;
const HEADER_GAP = 4;
const RECORD_GAP = 12;
const RECORD_BOTTOM = 8;
const MIN_EDGE = 16;
/** Between the video and the add-on's panel. */
const PANEL_GAP = 24;
/** The header's two equal sides (88 each) and its scene arrows and label (172). */
export const HEADER_WIDTH = 348;
/** Three zoom chips with 4 between them and 8 to the record button take 3 chips + CHIP_GAPS. */
export const CHIP_GAPS = 16;
const CHIP = { min: 32, max: 40 };
/** Under 350 wide (an iPhone with Display Zoom is 320) the button row reaches closer to the screen's edge. */
const NARROW_EDGE = 10;

export type CameraLayout = {
  frame: Rect;
  /** The video sits between the header and the record button. Otherwise it fills the screen, under them. */
  between: boolean;
  /** Side edge shared by the header, the video and the buttons. Less than the video's on phones too narrow for both rows. */
  edge: number;
  /** Width of a zoom chip when there are three, so they stay clear of the record button. */
  chip: number;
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
  const minEdge = screenW < 350 ? NARROW_EDGE : MIN_EDGE;
  if (screenW > screenH || covers) {
    return { frame: full, between: false, edge: minEdge, chip: chipWidth(screenW, minEdge), buttonBottom: safe.bottom + 12, buttonGap: 0 };
  }
  const buttonBottom = safe.bottom + RECORD_BOTTOM;
  const buttonTop = screenH - buttonBottom - RECORD;
  const y = safe.top + HEADER + HEADER_GAP;
  const width = Math.min(screenW, (buttonTop - RECORD_GAP - y) * (9 / 16));
  const height = width * (16 / 9);
  const x = (screenW - width) / 2;
  // A header icon's symbol sits 12 or more inside its button, so the row may reach 12 past the edge.
  const fits = Math.min((screenW - HEADER_WIDTH) / 2 + 12, (screenW - RECORD) / 2 - 3 * CHIP.min - CHIP_GAPS);
  const edge = Math.max(minEdge, Math.min(x, fits));
  return { frame: { x, y, width, height }, between: true, edge, chip: chipWidth(screenW, edge), buttonBottom, buttonGap: buttonTop - y - height };
}

/**
 * How far black must reach around the video, over the camera: an Android preview can be 4:3, wider than the box
 * (a tenth of the video's long side on each side), and anywhere the video leaves the screen uncovered it would show.
 */
export function surroundWidth({ x, y, width, height }: Rect): number {
  return Math.ceil(Math.max(x, y, Math.max(width, height) / 10));
}

/** The video while its take is trimmed: a little smaller, so the trim box fits under it instead of over its edge. */
export function trimFrame({ frame, between }: CameraLayout): Rect {
  if (!between) return frame;
  const height = frame.height - (TRIM_BOX - RECORD);
  const width = height * (9 / 16);
  return { x: frame.x + (frame.width - width) / 2, y: frame.y, width, height };
}

/**
 * The video beside the add-on's panel (src/pro.ts): above it, or left of it with the phone on its side. `panel` is
 * the panel's size, safe area included.
 */
export function finishFrame(
  { frame, between }: CameraLayout,
  screenW: number,
  screenH: number,
  safe: { top: number; bottom: number; left: number },
  panel: { width: number; height: number },
): Rect {
  const landscape = screenW > screenH;
  const area = landscape
    ? { x: safe.left + PANEL_GAP, y: safe.top + PANEL_GAP, right: screenW - panel.width - PANEL_GAP, bottom: screenH - safe.bottom - PANEL_GAP }
    : { x: 0, y: between ? frame.y : safe.top + HEADER + HEADER_GAP, right: screenW, bottom: screenH - panel.height - PANEL_GAP };
  const aspect = landscape ? 16 / 9 : 9 / 16;
  const width = Math.max(0, Math.min(frame.width, area.right - area.x, (area.bottom - area.y) * aspect));
  const height = width / aspect;
  return {
    x: area.x + (area.right - area.x - width) / 2,
    y: landscape ? area.y + (area.bottom - area.y - height) / 2 : area.y,
    width,
    height,
  };
}

function chipWidth(screenW: number, edge: number): number {
  const room = (screenW - 2 * edge - RECORD) / 2 - CHIP_GAPS;
  return Math.min(CHIP.max, Math.max(CHIP.min, Math.floor(room / 3)));
}
