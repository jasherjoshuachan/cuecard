import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sceneHeaderLabel } from '../src/a11y.ts';

test('header label carries the scene and how many are recorded', () => {
  assert.equal(sceneHeaderLabel(9, 25, 3), 'Scene 10 of 25, 3 of 25 recorded');
  assert.equal(sceneHeaderLabel(0, 1, 0), 'Scene 1 of 1, 0 of 1 recorded');
  assert.equal(sceneHeaderLabel(1, 2, 2), 'Scene 2 of 2, 2 of 2 recorded');
});

test('no script', () => {
  assert.equal(sceneHeaderLabel(0, 0, 0), 'No script');
});
