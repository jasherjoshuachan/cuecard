/**
 * What a screen reader says for the scene header. The progress lives here, not on the dots pill:
 * a pill that is one accessible element would hide the dot buttons inside it.
 */
export function sceneHeaderLabel(current: number, total: number, recorded: number): string {
  if (total <= 0) return 'No script';
  return `Scene ${current + 1} of ${total}, ${recorded} of ${total} recorded`;
}
