import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOW_STORAGE_MINUTES, lowStorageWarning, minutesLeft } from '../src/storage.ts';

const MB = 1024 * 1024;

test('minutesLeft divides free space by the size of a minute at that quality', () => {
  assert.equal(minutesLeft(450 * MB * 10, '4K', 60), 10);
  assert.equal(minutesLeft(130 * MB * 10, '1080p', 30), 10);
  assert.equal(minutesLeft(130 * MB * 10 - 1, '1080p', 30), 9);
});

test('minutesLeft treats missing or bad numbers as no room', () => {
  assert.equal(minutesLeft(0, '4K', 30), 0);
  assert.equal(minutesLeft(-5, '4K', 30), 0);
  assert.equal(minutesLeft(Number.NaN, '4K', 30), 0);
});

test('no warning when the threshold fits', () => {
  assert.equal(lowStorageWarning(450 * MB * LOW_STORAGE_MINUTES, '4K', 60), null);
  assert.equal(lowStorageWarning(64 * 1024 * MB, '4K', 60), null);
});

test('warning names the time left and suggests 1080p only when recording 4K', () => {
  assert.equal(
    lowStorageWarning(450 * MB * 2, '4K', 60),
    'There is room for about 2 minutes of 4K 60 fps video. Free up space on the phone or switch to 1080p in Settings.',
  );
  assert.equal(
    lowStorageWarning(130 * MB, '1080p', 30),
    'There is room for about 1 minute of 1080p 30 fps video. Free up space on the phone.',
  );
  assert.match(lowStorageWarning(10 * MB, '4K', 30) ?? '', /less than a minute/);
});
