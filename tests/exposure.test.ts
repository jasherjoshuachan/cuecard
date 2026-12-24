import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampExposure, exposureLabel, exposureStep } from '../src/exposure.ts';

test('every tap changes the whole number Android uses', () => {
  const step = exposureStep('android');
  const range = { min: -12, max: 12 };
  let v = 0;
  const seen = [1, 2, 3].map(() => (v = clampExposure(v + step, range, step)));
  assert.deepEqual(seen.map(Math.trunc), [1, 2, 3]);
  assert.equal(exposureLabel(v, step), '+3');
  assert.equal(exposureLabel(0, step), '0');
});

test('iPhone keeps half stops', () => {
  const step = exposureStep('ios');
  assert.equal(clampExposure(0.5, { min: -8, max: 8 }, step), 0.5);
  assert.equal(exposureLabel(0.5, step), '+0.5');
  assert.equal(exposureLabel(-1, step), '-1.0');
});

test('stays inside the camera range', () => {
  assert.equal(clampExposure(9, { min: -8, max: 8 }, 0.5), 8);
  assert.equal(clampExposure(-13, { min: -12, max: 12 }, 1), -12);
});
