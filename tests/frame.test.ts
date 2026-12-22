import assert from 'node:assert/strict';
import { test } from 'node:test';
import { videoFrame } from '../src/frame.ts';

test('tall portrait phone: full width, letterboxed top and bottom', () => {
  const r = videoFrame(393, 852);
  assert.equal(r.width, 393);
  assert.ok(Math.abs(r.height - 393 * (16 / 9)) < 0.001);
  assert.ok(r.y > 0 && Math.abs(r.y * 2 + r.height - 852) < 0.001);
});

test('wide landscape phone: full height, pillarboxed left and right', () => {
  const r = videoFrame(852, 393);
  assert.equal(r.height, 393);
  assert.ok(Math.abs(r.width - 393 * (16 / 9)) < 0.001);
  assert.ok(r.x > 0);
});
