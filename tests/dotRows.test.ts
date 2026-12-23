import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dotRows } from '../src/dotRows.ts';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
// Pixel 7 portrait: 412 wide, minus 2 x 16 margin and 2 x 8 padding.
const PORTRAIT = 412 - 32 - 16;

test('fits on one row when there is room', () => {
  assert.deepEqual(dotRows(3, PORTRAIT, 28, 2), [3]);
  assert.deepEqual(dotRows(12, PORTRAIT, 28, 2), [12]);
});

test('13 splits 7 + 6, not 12 + 1', () => {
  assert.deepEqual(dotRows(13, PORTRAIT, 28, 2), [7, 6]);
});

test('rows differ by at most one dot, even at high counts', () => {
  for (let n = 1; n <= 200; n++) {
    const rows = dotRows(n, PORTRAIT, 28, 2);
    assert.equal(sum(rows), n);
    assert.ok(Math.max(...rows) - Math.min(...rows) <= 1, `${n}: ${rows}`);
    assert.ok(rows.every((r) => r * 28 + (r - 1) * 2 <= PORTRAIT), `${n} overflows: ${rows}`);
  }
  assert.deepEqual(dotRows(100, PORTRAIT, 28, 2), [12, 11, 11, 11, 11, 11, 11, 11, 11]);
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
