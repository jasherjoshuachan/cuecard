import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insetsFor, intersect, PORTRAIT } from '../src/safeZones.ts';

test('All portrait is the max inset on each edge, plus TikTok\'s button step (matches BRIEF table)', () => {
  assert.deepEqual(insetsFor('all-portrait', false), {
    top: 0.15,
    bottom: 0.35,
    left: 0.1111,
    right: 0.1778,
    step: { from: 0.4375, right: 0.2778 },
  });
});

test('official pixel numbers, as fractions of the frame', () => {
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.0005, `${a} vs ${b}`);
  const t = PORTRAIT.tiktok.insets; // 720x1280
  near(t.top, 160 / 1280);
  near(t.bottom, 440 / 1280);
  near(t.left, 80 / 720);
  near(t.right, 80 / 720);
  near(t.step!.from, (1280 - 720) / 1280);
  near(t.step!.right, 200 / 720);
  const s = PORTRAIT['youtube-shorts'].insets; // 1080x1920
  near(s.top, 288 / 1920);
  near(s.bottom, 672 / 1920);
  near(s.left, 48 / 1080);
  near(s.right, 192 / 1080);
  assert.deepEqual(PORTRAIT['instagram-reels'].insets, { top: 0.14, bottom: 0.35, left: 0.06, right: 0.06 });
});

test('a step starts below the top line and ends above the bottom line', () => {
  for (const { insets } of Object.values(PORTRAIT)) {
    if (!insets.step) continue;
    assert.ok(insets.step.from > insets.top && insets.step.from < 1 - insets.bottom);
    assert.ok(insets.step.right > insets.right);
  }
});

test('a step no wider than the right inset is dropped', () => {
  const a = { top: 0.1, bottom: 0.1, left: 0, right: 0.3 };
  const b = { top: 0.1, bottom: 0.1, left: 0, right: 0.1, step: { from: 0.5, right: 0.2 } };
  assert.equal(intersect([a, b]).step, undefined);
});

test('single platform returns its own insets', () => {
  assert.deepEqual(insetsFor('tiktok', false), PORTRAIT.tiktok.insets);
});

test('landscape always uses YouTube 16:9, off draws nothing', () => {
  assert.deepEqual(insetsFor('tiktok', true), { top: 0.04, bottom: 0.1, left: 0.03, right: 0.03 });
  assert.equal(insetsFor('off', false), null);
});

test('intersect never goes below zero', () => {
  assert.deepEqual(intersect([]), { top: 0, bottom: 0, left: 0, right: 0 });
});
