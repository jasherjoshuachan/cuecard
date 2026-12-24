// The order of an export, and what a second try may skip. Pure logic, no expo imports, so it can be unit tested.

/**
 * Saves every clip, then one joined video when there is more than one clip.
 * `saved` lists the clips an earlier, failed try already put in Photos, so trying again adds no copies.
 * A finished export takes its own clips off it: exporting again on purpose saves everything again.
 */
export async function exportClips(
  clips: string[],
  saved: Set<string>,
  io: { saveClip: (clip: string) => Promise<unknown>; join: (clips: string[]) => Promise<string>; saveJoined: (uri: string) => Promise<unknown> },
): Promise<void> {
  for (const clip of clips) {
    if (saved.has(clip)) continue;
    await io.saveClip(clip);
    saved.add(clip);
  }
  if (clips.length > 1) await io.saveJoined(await io.join(clips));
  clips.forEach((clip) => saved.delete(clip));
}
