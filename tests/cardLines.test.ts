import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shownLines, typingLayout } from '../src/cardLines.ts';

test('upright there is room for four lines with the buttons under them', () => {
  assert.deepEqual(typingLayout(430, 29), { beside: false, lines: 4 });
  assert.deepEqual(typingLayout(Infinity, 29), { beside: false, lines: 4 });
});

test('on its side the buttons move beside the words, which leaves more lines', () => {
  assert.deepEqual(typingLayout(122, 29), { beside: true, lines: 3 }); // iPhone 17
  assert.deepEqual(typingLayout(65, 29), { beside: true, lines: 1 }); // Pixel 7
});

test('normal text shows four lines, also where Android rounds a line up to a whole pixel', () => {
  assert.equal(shownLines(4, 29, 29, 3), 4);
  for (const size of [18, 20, 22, 24, 26, 28, 30, 32]) {
    const lineHeight = Math.round(size * 1.3);
    for (const dpi of [240, 260, 280, 300, 340, 390, 411, 420, 460, 480, 560]) {
      const drawn = Math.ceil((lineHeight * dpi) / 160) / (dpi / 160);
      assert.equal(shownLines(4, lineHeight, drawn, 3), 4, `${size} at ${dpi} dpi`);
    }
  }
});

test('large text: three whole lines upright, and on its side the card does not get taller', () => {
  assert.equal(shownLines(4, 29, 29 * 1.8, 3), 3);
  for (const lines of [2, 4]) {
    for (let growth = 1; growth <= 1.8; growth += 0.05) {
      const shown = shownLines(lines, 29, 29 * growth, 1);
      assert.ok(shown >= 1 && (shown === 1 || shown * growth <= lines * 1.13), `${lines} lines at ${growth}`);
    }
  }
});

test('there is always one line to type on', () => {
  assert.deepEqual(typingLayout(0, 42), { beside: true, lines: 1 });
});
