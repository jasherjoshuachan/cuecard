import assert from 'node:assert/strict';
import { test } from 'node:test';
import { typingLayout } from '../src/cardLines.ts';

test('upright there is room for four lines with the buttons under them', () => {
  assert.deepEqual(typingLayout(430, 29), { beside: false, lines: 4 });
  assert.deepEqual(typingLayout(Infinity, 29), { beside: false, lines: 4 });
});

test('on its side the buttons move beside the words, which leaves more lines', () => {
  assert.deepEqual(typingLayout(122, 29), { beside: true, lines: 3 }); // iPhone 17
  assert.deepEqual(typingLayout(65, 29), { beside: true, lines: 1 }); // Pixel 7
});

test('there is always one line to type on', () => {
  assert.deepEqual(typingLayout(0, 42), { beside: true, lines: 1 });
});
