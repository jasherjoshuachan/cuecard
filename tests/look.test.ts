import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalize, type Script } from '../src/library.ts';
import { brighten, fitLook, longestExposure, type Look, lookToApply, shouldTakeLook, validLook } from '../src/look.ts';

const back: Look = { camera: 'back', duration: 0.0164, iso: 2304, gains: { redGain: 2.08, greenGain: 2.42, blueGain: 1 }, lens: 0.533 };
const all = { exposure: true, whiteBalance: true, focus: true };

test('a saved look is used only with the setting on and on the camera it was taken with', () => {
  assert.equal(lookToApply(true, back, 'back'), back);
  assert.equal(lookToApply(false, back, 'back'), null);
  assert.equal(lookToApply(true, back, 'front'), null);
  assert.equal(lookToApply(true, undefined, 'back'), null);
});

test('a take saves a new look when none fits this camera', () => {
  assert.equal(shouldTakeLook(true, undefined, 'back', all), true);
  assert.equal(shouldTakeLook(true, back, 'front', all), true, 'flipped camera: lock again');
  assert.equal(shouldTakeLook(true, back, 'back', all), false, 'already locked');
  assert.equal(shouldTakeLook(false, undefined, 'back', all), false, 'setting off');
});

test('a camera that locks neither brightness nor colour never saves a look', () => {
  assert.equal(shouldTakeLook(true, undefined, 'front', { exposure: false, whiteBalance: false, focus: false }), false);
  assert.equal(shouldTakeLook(true, undefined, 'front', { exposure: false, whiteBalance: true, focus: false }), true);
});

test('a look from disk is checked before it reaches the camera', () => {
  assert.deepEqual(validLook(back), back);
  const front = { ...back, camera: 'front', lens: undefined };
  assert.deepEqual(validLook(front), { camera: 'front', duration: back.duration, iso: back.iso, gains: back.gains });
  assert.equal(validLook(null), undefined);
  assert.equal(validLook({ ...back, camera: 'side' }), undefined);
  assert.equal(validLook({ ...back, iso: 0 }), undefined);
  assert.equal(validLook({ ...back, duration: Number.NaN }), undefined);
  assert.equal(validLook({ ...back, gains: { redGain: 1, greenGain: 1 } }), undefined);
  assert.equal(validLook({ ...back, lens: 3 })?.lens, undefined, 'a lens outside 0 to 1 is dropped, the rest kept');
});

test('loading keeps a good look and drops a broken one', () => {
  const s = (id: string, look: unknown): Script =>
    ({ id, title: '', scenes: [{ text: 'Hi', takes: 1 }], current: 0, textSize: 22, updated: 1, look }) as Script;
  const lib = normalize({ active: 'a', scripts: [s('a', back), s('b', { camera: 'back' })], settings: {} });
  assert.deepEqual(lib.scripts[0].look, back);
  assert.equal('look' in lib.scripts[1], false);
});

test('a saved look is pulled inside what the camera accepts now', () => {
  const at30 = { ...back, duration: 1 / 30, iso: 3000, gains: { redGain: 0.9, greenGain: 2, blueGain: 9 } };
  const fitted = fitLook(at30, { minDuration: 0.0001, maxDuration: 1 / 60, minISO: 25, maxISO: 2304, maxGain: 4 });
  assert.equal(fitted.duration, 1 / 60);
  assert.equal(fitted.iso, 2304);
  assert.deepEqual(fitted.gains, { redGain: 1, greenGain: 2, blueGain: 4 });
  assert.equal(fitted.lens, back.lens);
  const dim = fitLook({ ...back, duration: 1 / 30, iso: 400 }, { minDuration: 0.0001, maxDuration: 1 / 60, minISO: 25, maxISO: 2304, maxGain: 4 });
  assert.equal(dim.duration, 1 / 60);
  assert.equal(Math.round(dim.iso), 800, 'half the time, twice the ISO: same brightness');
  assert.deepEqual(fitLook(back, { minDuration: 0.0001, maxDuration: 0.04, minISO: 25, maxISO: 3000, maxGain: 4 }), back);
});

test('the brightness buttons change a locked look: a stop doubles or halves the ISO', () => {
  assert.equal(brighten(back, 1).iso, back.iso * 2);
  assert.ok(Math.abs(brighten(back, -0.5).iso - back.iso / Math.SQRT2) < 1e-9);
  assert.equal(brighten(back, 0), back);
  assert.equal(brighten(back, 1).duration, back.duration);
});

test('past the highest ISO, a longer exposure makes up the rest where the frame allows it', () => {
  const r = { minDuration: 0.0001, maxDuration: 1 / 30, minISO: 25, maxISO: 2304, maxGain: 4 };
  const fitted = fitLook({ ...back, duration: 1 / 120, iso: 4608 }, r);
  assert.equal(fitted.iso, 2304);
  assert.ok(Math.abs(fitted.duration - 1 / 60) < 1e-9, `duration ${fitted.duration}`);
});

test('a locked exposure never runs longer than one frame, so the frame rate holds', () => {
  assert.equal(longestExposure(0.5, 60), 1 / 60);
  assert.equal(longestExposure(0.5, 30), 1 / 30);
  assert.equal(longestExposure(0.01, 30), 0.01);
  assert.equal(longestExposure(0.5, 0), 0.5);
  // A dim room at the highest ISO, made two stops brighter at 60 fps: ISO and time both stay at their limit.
  const r = { minDuration: 0.0001, maxDuration: longestExposure(0.5, 60), minISO: 25, maxISO: 2304, maxGain: 4 };
  const fitted = fitLook(brighten({ ...back, duration: 1 / 60, iso: 2304 }, 2), r);
  assert.equal(fitted.duration, 1 / 60);
  assert.equal(fitted.iso, 2304);
});
