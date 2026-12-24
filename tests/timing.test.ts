import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clock, formatDuration, keptSeconds, readingSeconds, scriptReadingSeconds, wordCount } from '../src/timing.ts';

test('wordCount ignores extra spaces and line breaks', () => {
  assert.equal(wordCount('  Hello   there\nfriend  '), 3);
  assert.equal(wordCount(''), 0);
  assert.equal(wordCount('   \n '), 0);
});

test('readingSeconds is words over 2.5 a second, rounded up, at least 1', () => {
  assert.equal(readingSeconds(''), 0);
  assert.equal(readingSeconds('Hi'), 1);
  assert.equal(readingSeconds('one two three four five'), 2);
  assert.equal(readingSeconds('one two three four five six'), 3);
  assert.equal(readingSeconds(Array(150).fill('word').join(' ')), 60);
});

test('scriptReadingSeconds adds the scenes', () => {
  assert.equal(scriptReadingSeconds([{ text: 'one two three four five' }, { text: 'Hi' }]), 3);
  assert.equal(scriptReadingSeconds([]), 0);
});

test('keptSeconds counts a trimmed take as trimmed', () => {
  assert.equal(keptSeconds([{ clip: 'a.mp4', duration: 7.4, trim: { start: 1, end: 6 } }, { clip: 'b.mp4', duration: 3 }]), 8);
});

test('keptSeconds counts only scenes with a kept clip and a length', () => {
  assert.equal(
    keptSeconds([
      { clip: 'a.mp4', duration: 7.4 },
      { clip: 'b.mp4' },
      { duration: 9 },
      { clip: 'c.mp4', duration: 3.1 },
    ]),
    10.5,
  );
});

test('formatDuration uses seconds under a minute, m:ss above', () => {
  assert.equal(formatDuration(0), '0 s');
  assert.equal(formatDuration(8.4), '8 s');
  assert.equal(formatDuration(59.6), '1:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3600), '60:00');
  assert.equal(formatDuration(-3), '0 s');
});

test('clock is always minutes and seconds, rounded', () => {
  assert.equal(clock(0), '0:00');
  assert.equal(clock(7.6), '0:08');
  assert.equal(clock(59.6), '1:00');
  assert.equal(clock(65), '1:05');
});
