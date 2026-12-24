import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frameTimes, moveEnd, moveStart, openTrim, storedTrim, takeSeconds, tenths } from '../src/trim.ts';

test('the ends stay inside the take and half a second apart', () => {
  const t = { start: 1, end: 6 };
  assert.deepEqual(moveStart(t, 2.346), { start: 2.35, end: 6 });
  assert.deepEqual(moveStart(t, -3), { start: 0, end: 6 });
  assert.deepEqual(moveStart(t, 9), { start: 5.5, end: 6 });
  assert.deepEqual(moveEnd(t, 4, 7.4), { start: 1, end: 4 });
  assert.deepEqual(moveEnd(t, 99, 7.4), { start: 1, end: 7.4 });
  assert.deepEqual(moveEnd(t, 0, 7.4), { start: 1, end: 1.5 });
});

test('a take shorter than half a second cannot be trimmed', () => {
  const all = openTrim(undefined, 0.3);
  assert.deepEqual(all, { start: 0, end: 0.3 });
  assert.deepEqual(moveStart(all, 0.2), all);
  assert.deepEqual(moveEnd(all, 0.1, 0.3), all);
});

test('opening shows the stored trim, kept inside the take', () => {
  assert.deepEqual(openTrim({ start: 1, end: 5 }, 7), { start: 1, end: 5 });
  assert.deepEqual(openTrim({ start: 1, end: 7.2 }, 7), { start: 1, end: 7 });
  assert.deepEqual(openTrim({ start: 8, end: 9 }, 7), { start: 6.5, end: 7 });
});

test('an end left close to the edge snaps to it', () => {
  const t = { start: 1, end: 6 };
  assert.equal(moveStart(t, 0.07).start, 0);
  assert.equal(moveStart(t, 0.1).start, 0.1);
  assert.equal(moveEnd(t, 7.35, 7.4123).end, 7.4123);
  assert.equal(moveEnd(t, 7.3, 7.4).end, 7.3);
});

test('keeping the whole take stores no trim', () => {
  assert.equal(storedTrim({ start: 0, end: 7 }, 7), undefined);
  assert.deepEqual(storedTrim({ start: 1, end: 7 }, 7), { start: 1, end: 7 });
});

test('a trimmed take counts only what is kept', () => {
  assert.equal(takeSeconds({ duration: 7.4, trim: { start: 1, end: 6 } }), 5);
  assert.equal(takeSeconds({ duration: 7.4 }), 7.4);
  assert.equal(takeSeconds({ trim: { start: 1, end: 6 } }), 5);
  assert.equal(takeSeconds({}), undefined);
});

test('tenths of a second, carried over right', () => {
  assert.equal(tenths(5.3), '0:05.3');
  assert.equal(tenths(5.96), '0:06.0');
  assert.equal(tenths(59.97), '1:00.0');
  assert.equal(tenths(65), '1:05.0');
  assert.equal(tenths(-1), '0:00.0');
});

test('one filmstrip picture from the middle of each part', () => {
  assert.deepEqual(frameTimes(8, 4), [1, 3, 5, 7]);
});
