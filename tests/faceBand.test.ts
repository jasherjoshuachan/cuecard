import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faceBand, PORTRAIT_FOCUS } from '../src/faceBand.ts';
import { videoFrame } from '../src/frame.ts';

// iPhone XR: 414 x 896 points.
const portrait = videoFrame(414, 896);
const landscape = videoFrame(896, 414);

test('focus zone matches the video-craft numbers on 1080x1920', () => {
  assert.equal(Math.round(PORTRAIT_FOCUS.top * 1920), 285);
  assert.equal(Math.round(PORTRAIT_FOCUS.bottom * 1920), 1440);
});

test('portrait: band starts under the cue card and ends above the controls', () => {
  // Cue card ends at 300pt, controls start at 720pt.
  const b = faceBand(portrait, 300, 720, false);
  assert.equal(b.top, 300);
  const zoneBottom = portrait.y + PORTRAIT_FOCUS.bottom * portrait.height;
  assert.equal(b.bottom, Math.min(720, zoneBottom));
});

test('portrait: band never leaves the platform focus zone', () => {
  // Nothing on screen covering the preview: the band is exactly the focus zone.
  const b = faceBand(portrait, 0, 896, false);
  assert.equal(b.top, portrait.y + PORTRAIT_FOCUS.top * portrait.height);
  assert.equal(b.bottom, portrait.y + PORTRAIT_FOCUS.bottom * portrait.height);
});

test('a very tall cue card falls back to the focus zone instead of a sliver', () => {
  const b = faceBand(portrait, 640, 720, false);
  assert.equal(b.top, portrait.y + PORTRAIT_FOCUS.top * portrait.height);
});

test('landscape: band is the clear window inside the frame', () => {
  const b = faceBand(landscape, 150, 330, true);
  assert.deepEqual(b, { top: 150, bottom: 330 });
});

test('landscape: band is clamped to the recorded frame', () => {
  const b = faceBand(landscape, -20, 999, true);
  assert.deepEqual(b, { top: landscape.y, bottom: landscape.y + landscape.height });
});
