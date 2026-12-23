import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dotRows } from '../src/dotRows.ts';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
// Room for the dots: screen width minus safe insets, 2 x 16 margin and 2 x 8 padding.
const room = (width: number, insets = 0) => width - insets - 32 - 16;
const PORTRAIT = room(412); // Pixel 7
const WIDTHS: [string, number][] = [
  ['small Android portrait (360)', room(360)],
  ['iPhone SE portrait (375)', room(375)],
  ['Pixel 7 portrait (412)', PORTRAIT],
  ['iPhone XR portrait (414)', room(414)],
  ['iPhone SE landscape (667)', room(667)],
  ['iPhone XR landscape (896, 2 x 48 insets)', room(896, 96)],
  ['Pixel 7 landscape (915, 2 x 48 insets)', room(915, 96)],
];

test('fits on one row when there is room', () => {
  assert.deepEqual(dotRows(3, PORTRAIT, 28, 2), [3]);
  assert.deepEqual(dotRows(12, PORTRAIT, 28, 2), [12]);
});

test('13 splits 7 + 6, not 12 + 1', () => {
  assert.deepEqual(dotRows(13, PORTRAIT, 28, 2), [7, 6]);
});

test('rows differ by at most one dot and never overflow, on narrow phones and in landscape', () => {
  for (const [name, w] of WIDTHS) {
    const fit = Math.floor((w + 2) / 30);
    for (let n = 1; n <= 200; n++) {
      const rows = dotRows(n, w, 28, 2);
      assert.equal(sum(rows), n, `${name}, ${n}`);
      assert.ok(Math.max(...rows) - Math.min(...rows) <= 1, `${name}, ${n}: ${rows}`);
      assert.ok(rows.every((r) => r * 28 + (r - 1) * 2 <= w), `${name}, ${n} overflows: ${rows}`);
      // No more rows than needed: one row fewer could not hold every dot.
      assert.equal(rows.length, Math.ceil(n / fit), `${name}, ${n}: ${rows.length} rows`);
    }
  }
  assert.deepEqual(dotRows(100, PORTRAIT, 28, 2), [12, 11, 11, 11, 11, 11, 11, 11, 11]);
});

test('a narrow phone wraps sooner than a wide one', () => {
  assert.deepEqual(dotRows(13, room(360), 28, 2), [7, 6]); // 10 fit on a row
  assert.deepEqual(dotRows(11, room(360), 28, 2), [6, 5]);
  assert.deepEqual(dotRows(11, PORTRAIT, 28, 2), [11]);
  assert.deepEqual(dotRows(25, room(915, 96), 28, 2), [25]); // 25 fit on a row
  assert.deepEqual(dotRows(26, room(915, 96), 28, 2), [13, 13]);
});

test('the last dot needs no trailing gap', () => {
  // 3 dots are 3 x 28 + 2 x 2 = 88 px, so 88 px of room holds all three.
  assert.deepEqual(dotRows(3, 88, 28, 2), [3]);
  assert.deepEqual(dotRows(3, 87, 28, 2), [2, 1]);
});

test('no dots, and a room too narrow for even one', () => {
  assert.deepEqual(dotRows(0, PORTRAIT, 28, 2), []);
  assert.deepEqual(dotRows(2, 10, 28, 2), [1, 1]);
});
