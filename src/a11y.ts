import { clipsIn, type Scene } from './project.ts'; // with .ts, so Node can run the tests

/**
 * What a screen reader says for the scene header. The progress lives here, not on the dots pill:
 * a pill that is one accessible element would hide the dot buttons inside it.
 */
export function sceneHeaderLabel(current: number, total: number, recorded: number): string {
  if (total <= 0) return 'No script';
  return `Scene ${current + 1} of ${total}, ${recorded} of ${total} recorded`;
}

/**
 * Scenes with a kept clip. Counted from the scenes, not the dots: while a retake of a kept scene is
 * under review its dot shows "pending", but its kept clip is still there until the new take replaces it.
 */
export function recordedCount(scenes: readonly Pick<Scene, 'clip' | 'others'>[]): number {
  return scenes.filter((s) => clipsIn(s).length > 0).length;
}

/**
 * What a screen reader says for a scene dot. "Recorded" follows the kept clip, not the dot's colour:
 * a kept scene's dot shows "pending" while a retake is under review, but its clip is still there.
 */
export function dotLabel(index: number, kept: boolean): string {
  return `Go to scene ${index + 1}${kept ? ', recorded' : ''}`;
}
