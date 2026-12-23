import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dotLabel, recordedCount, sceneHeaderLabel } from '../src/a11y.ts';

test('header label carries the scene and how many are recorded', () => {
  assert.equal(sceneHeaderLabel(9, 25, 3), 'Scene 10 of 25, 3 of 25 recorded');
  assert.equal(sceneHeaderLabel(0, 1, 0), 'Scene 1 of 1, 0 of 1 recorded');
  assert.equal(sceneHeaderLabel(1, 2, 2), 'Scene 2 of 2, 2 of 2 recorded');
});

test('no script', () => {
  assert.equal(sceneHeaderLabel(0, 0, 0), 'No script');
});

test('recorded count is the kept clips, whatever is under review', () => {
  const kept = { text: 'a', clip: 'scene-1-take-1.mov', takes: 1 };
  const empty = { text: 'b', takes: 0 };
  assert.equal(recordedCount([]), 0);
  assert.equal(recordedCount([empty, empty]), 0);
  // Reviewing a retake of a kept scene: its kept clip still counts.
  assert.equal(recordedCount([kept, empty]), 1);
  assert.equal(recordedCount([kept, kept]), 2);
});

test('dot label says recorded when the scene has a kept clip, even while a retake is under review', () => {
  assert.equal(dotLabel(0, true), 'Go to scene 1, recorded');
  assert.equal(dotLabel(4, false), 'Go to scene 5');
});
