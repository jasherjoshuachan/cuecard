// When to save and when it is safe to delete a take. Pure logic, no expo imports, so it can be unit tested.

/**
 * Deletes a replaced or removed take only after a save that no longer points at it has worked.
 * If the save fails (a full phone), the old take stays, so the last good save still has its clip.
 */
export function createSaver<L>(io: {
  /** Returns false when the save failed. */
  save: (lib: L) => boolean;
  remove: (clip: string) => void;
  /** Called on the first failure in a row, not on every one. */
  onFail: () => void;
}) {
  let waiting: string[] = [];
  let failing = false;

  const save = (lib: L) => {
    if (!io.save(lib)) {
      if (!failing) io.onFail();
      failing = true;
      return;
    }
    failing = false;
    const done = waiting;
    waiting = [];
    done.forEach(io.remove);
  };

  return {
    /** Marks a take for deletion after the next save that works. */
    discard: (clip: string | undefined) => {
      if (clip) waiting.push(clip);
    },
    save,
    /** Tries a failed save again, and says so if it still fails. Does nothing when the last save worked. */
    retry: (lib: L) => {
      if (!failing) return;
      failing = false;
      save(lib);
    },
  };
}
