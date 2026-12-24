import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fpsNote, resolutionNote } from '../src/captureNote.ts';

const uhd = { width: 3840, height: 2160 };
const fhd = { width: 1920, height: 1080 };

test('says nothing when the camera records what was picked, or has not started', () => {
  assert.equal(resolutionNote({ resolution: '4K', fps: 60 }, 60, { size: uhd }), undefined);
  assert.equal(resolutionNote({ resolution: '1080p', fps: 30 }, 60, { size: fhd }), undefined);
  assert.equal(resolutionNote({ resolution: '4K', fps: 60 }, 60, {}), undefined);
  assert.equal(fpsNote({ resolution: '4K', fps: 60 }, 60, { fps: 60 }), undefined);
  assert.equal(fpsNote({ resolution: '4K', fps: 60 }, 60, {}), undefined);
});

test('names the resolution it really records, whichever way the picture is turned', () => {
  assert.equal(resolutionNote({ resolution: '4K', fps: 30 }, 60, { size: fhd }), 'This camera records 1080p');
  assert.equal(resolutionNote({ resolution: '4K', fps: 30 }, 60, { size: { width: 1080, height: 1920 } }), 'This camera records 1080p');
  assert.equal(resolutionNote({ resolution: '1080p', fps: 30 }, 30, { size: { width: 1280, height: 720 } }), 'This camera records 720p');
});

test('names 60 fps only when the camera can do it, because 30 fps may bring 4K back', () => {
  assert.equal(resolutionNote({ resolution: '4K', fps: 60 }, 60, { size: fhd }), 'This camera records 1080p at 60 fps');
  assert.equal(resolutionNote({ resolution: '4K', fps: 60 }, 30, { size: fhd }), 'This camera records 1080p');
  assert.equal(resolutionNote({ resolution: '4K', fps: 60 }, 60, { size: fhd, fps: 30 }), 'This camera records 1080p');
});

test('says when the frame rate is lower than picked', () => {
  assert.equal(fpsNote({ resolution: '4K', fps: 60 }, 30, {}), 'This camera tops out at 30 fps');
  assert.equal(fpsNote({ resolution: '4K', fps: 60 }, 60, { fps: 30 }), 'This camera records 30 fps');
});
