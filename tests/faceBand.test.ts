import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faceBand, PORTRAIT_FOCUS } from '../src/faceBand.ts';
import { videoFrame } from '../src/frame.ts';
import { insetsFor } from '../src/safeZones.ts';

const ALL = insetsFor('all-portrait', false)!;
const NONE = { top: 0, bottom: 0, left: 0, right: 0 };

// iPhone XR: 414 x 896 points.
const portrait = videoFrame(414, 896);
const landscape = videoFrame(896, 414);

test('focus zone matches the video-craft numbers on 1080x1920', () => {
  assert.equal(Math.round(PORTRAIT_FOCUS.top * 1920), 285);
  assert.equal(Math.round(PORTRAIT_FOCUS.bottom * 1920), 1440);
});

test('portrait: band starts under the cue card and ends above the controls', () => {
  // Cue card ends at 300pt, controls start at 720pt.
  const b = faceBand(portrait, 300, 720, false, NONE);
  assert.equal(b.top, 300);
  const zoneBottom = portrait.y + PORTRAIT_FOCUS.bottom * portrait.height;
  assert.equal(b.bottom, Math.min(720, zoneBottom));
});

test('portrait: band never leaves the platform focus zone', () => {
  // Nothing on screen covering the preview: the band is exactly the focus zone.
  const b = faceBand(portrait, 0, 896, false, NONE);
  assert.equal(b.top, portrait.y + PORTRAIT_FOCUS.top * portrait.height);
  assert.equal(b.bottom, portrait.y + PORTRAIT_FOCUS.bottom * portrait.height);
});

test('a very tall cue card falls back to the focus zone instead of a sliver', () => {
  const b = faceBand(portrait, 640, 720, false, NONE);
  assert.equal(b.top, portrait.y + PORTRAIT_FOCUS.top * portrait.height);
});

test('landscape: band is the clear window inside the frame', () => {
  const b = faceBand(landscape, 150, 330, true, ALL);
  assert.deepEqual(b, { top: 150, bottom: 330 });
});

test('landscape: band is clamped to the recorded frame', () => {
  const b = faceBand(landscape, -20, 999, true, ALL);
  assert.deepEqual(b, { top: landscape.y, bottom: landscape.y + landscape.height });
});

test('portrait: band ends at the safe-zone bottom line, never in the caption area', () => {
  const b = faceBand(portrait, 0, 896, false, ALL);
  assert.equal(b.bottom, portrait.y + (1 - ALL.bottom) * portrait.height);
  assert.ok(b.bottom < portrait.y + PORTRAIT_FOCUS.bottom * portrait.height);
});

test('portrait: a lighter guide keeps the focus zone as the limit', () => {
  const linkedin = insetsFor('linkedin', false)!; // bottom 0.11: its line is lower than the focus zone
  const b = faceBand(portrait, 0, 896, false, linkedin);
  assert.equal(b.bottom, portrait.y + PORTRAIT_FOCUS.bottom * portrait.height);
});
