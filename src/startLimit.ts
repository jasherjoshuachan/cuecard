// A recording start that never answers. Pure logic, no expo imports, so it can be unit tested.

/**
 * How long a recording may take to start. Usually well under a second. On Android the camera's recorder can get
 * stuck after a pause (it waits for a surface that is never let go) and then never starts nor reports an error.
 */
export const START_LIMIT_MS = 5000;

/** Waits for `started`, up to `ms`. False when time ran out; an error before then is passed on. */
export async function startedInTime(started: Promise<unknown>, ms = START_LIMIT_MS): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), ms);
  });
  try {
    return await Promise.race([started.then(() => true as const), limit]);
  } finally {
    clearTimeout(timer);
  }
}
