/** The most the script grows with the phone's text size. Its own size, in Settings, still goes up from here. */
export const SCRIPT_GROWTH = 1.8;

/**
 * Whole lines the card shows, never half of one. `drawn` is a line's real height: taller than `lineHeight` with large
 * text on the phone, and a hair taller on some Android screens, where it is rounded up to a whole pixel (the 0.12).
 */
export function shownLines(lines: number, lineHeight: number, drawn: number, atLeast: number): number {
  return Math.min(lines, Math.max(atLeast, Math.floor((lineHeight * lines) / drawn + 0.12)));
}

const MOST = 4;
/** The card's height without its words, and a gap below: with Cancel and Save under them, or beside them. */
const UNDER = 12 + 8 + 1 + 44 + 2 + 8;
const BESIDE = 4 + 4 + 2 + 8;

/**
 * How the card fits while typing. `room` is from the top of the card to the keyboard or the record controls.
 * A phone on its side leaves so little that Cancel and Save move beside the words, or they would be covered.
 */
export function typingLayout(room: number, lineHeight: number): { beside: boolean; lines: number } {
  const fit = (rest: number) => Math.min(MOST, Math.max(1, Math.floor((room - rest) / lineHeight)));
  const beside = fit(UNDER) < 2;
  return { beside, lines: fit(beside ? BESIDE : UNDER) };
}
