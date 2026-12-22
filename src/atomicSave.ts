// Pure save logic, kept free of expo imports so it can be unit tested.

/** The parts of an expo-file-system File that saving needs. */
export type SaveFile<F> = {
  readonly exists: boolean;
  writeSync(text: string): void;
  textSync(): string;
  moveSync(to: F, opts: { overwrite: boolean }): void;
};

/**
 * Writes the text to a temp file, then swaps it over the real file, so a crash mid-write
 * never leaves a half-written project.
 *
 * `make` must return a NEW file object on every call: in expo-file-system 58, moveSync changes
 * the moved object's uri to the destination, so a reused temp object would point at the real
 * file after the first save, and the next save would move the file onto itself and throw.
 */
export function saveAtomic<F extends SaveFile<F>>(make: (name: 'real' | 'tmp') => F, text: string): void {
  const tmp = make('tmp');
  tmp.writeSync(text);
  tmp.moveSync(make('real'), { overwrite: true });
}

/** Reads the real file, or the temp file if the app died between the write and the swap. */
export function readAtomic<F extends SaveFile<F>>(make: (name: 'real' | 'tmp') => F): string | null {
  for (const name of ['real', 'tmp'] as const) {
    const f = make(name);
    if (f.exists) return f.textSync();
  }
  return null;
}
