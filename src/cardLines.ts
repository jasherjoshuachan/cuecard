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
