import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cameraLayout, finishFrame, CHIP_GAPS, HEADER, HEADER_WIDTH, RECORD, surroundWidth, TRIM_BOX, trimFrame, videoFrame } from '../src/frame.ts';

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

// width, height, safe top, safe bottom
const PHONES: [string, number, number, number, number, boolean][] = [
  ['iPhone 17', 402, 874, 62, 34, true],
  ['iPhone XR', 414, 896, 48, 34, true],
  ['Android 20:9', 411, 914, 24, 24, true],
  ['Android 18:9, three buttons', 360, 720, 24, 48, true],
  ['Android 21:9', 360, 840, 24, 24, true],
  ['iPhone 13 mini', 375, 812, 50, 34, true],
  ['iPhone 15', 393, 852, 59, 34, true],
  ['Android 360 x 760, three buttons', 360, 760, 24, 48, true],
  ['iPhone SE', 375, 667, 20, 0, false],
  ['Android 16:9', 360, 640, 24, 0, false],
];

test('portrait: neither row of buttons crosses the edge of the video', () => {
  for (const [name, w, h, top, bottom, between] of PHONES) {
    const l = cameraLayout(w, h, { top, bottom });
    assert.equal(l.between, between, name);
    const videoTop = l.frame.y;
    const videoBottom = l.frame.y + l.frame.height;
    const buttonsTop = h - l.buttonBottom - RECORD;
    if (between) {
      assert.ok(top + HEADER <= videoTop, `${name}: header`);
      assert.ok(videoBottom <= buttonsTop - 12 + 0.001, `${name}: buttons`);
      assert.ok(Math.abs(buttonsTop - videoBottom - l.buttonGap) < 0.001, `${name}: gap`);
    } else {
      assert.ok(videoTop <= top, `${name}: header over the video`);
      assert.ok(videoBottom >= h - l.buttonBottom, `${name}: buttons over the video`);
    }
  }
});

test('portrait: the video is always 9:16, centred and on the screen', () => {
  for (const [name, w, h, top, bottom] of PHONES) {
    const { frame: f, edge } = cameraLayout(w, h, { top, bottom });
    assert.ok(Math.abs(f.height / f.width - 16 / 9) < 0.001, name);
    assert.ok(f.x >= 0 && Math.abs(f.x * 2 + f.width - w) < 0.001, name);
    assert.ok(edge >= 16 && (edge === Math.max(16, f.x) || edge < f.x), name);
  }
});

test('the approved numbers on a 402 x 874 screen', () => {
  const { frame: f, buttonBottom } = cameraLayout(402, 874, { top: 62, bottom: 34 });
  assert.deepEqual([f.x, f.y, f.width, f.height].map((n) => Math.round(n * 10) / 10), [21.6, 110, 358.9, 638]);
  assert.equal(buttonBottom, 42);
});

test('on its side nothing changes: full height, buttons over the video', () => {
  const l = cameraLayout(874, 402, { top: 0, bottom: 21 });
  assert.equal(l.between, false);
  assert.deepEqual(l.frame, videoFrame(874, 402));
  assert.deepEqual([l.edge, l.buttonBottom, l.buttonGap], [16, 33, 0]);
});

test('the trim box never crosses the edge of the video either', () => {
  for (const [name, w, h, top, bottom, between] of PHONES) {
    const l = cameraLayout(w, h, { top, bottom });
    const f = trimFrame(l);
    if (!between) assert.deepEqual(f, l.frame, name);
    else assert.ok(f.y + f.height <= h - l.buttonBottom - TRIM_BOX - 12 + 0.001, name);
    assert.ok(Math.abs(f.height / f.width - 16 / 9) < 0.001 && Math.abs(f.x * 2 + f.width - w) < 0.001, name);
  }
});

test('the header and three zoom chips fit beside each other on every phone', () => {
  for (const [name, w, h, top, bottom, between] of PHONES) {
    const { edge, chip } = cameraLayout(w, h, { top, bottom });
    assert.ok(chip >= 36 && 3 * chip + CHIP_GAPS <= (w - 2 * edge - RECORD) / 2, `${name}: chips ${chip}`);
    if (between) assert.ok(HEADER_WIDTH + 2 * (edge - 12) <= w, `${name}: header`);
  }
});

test('on a 320 wide screen the zoom chips still stay clear of the record button', () => {
  // iPhones with Display Zoom: with a notch, and an SE.
  for (const [h, top, bottom] of [[693, 47, 34], [568, 20, 0]]) {
    const { edge, chip } = cameraLayout(320, h, { top, bottom });
    assert.deepEqual([edge, chip], [10, 32], `320 x ${h}`);
    assert.ok(3 * chip + CHIP_GAPS <= (320 - 2 * edge - RECORD) / 2, `320 x ${h}`);
  }
});

test('the iPhones keep one edge for the video and both rows', () => {
  for (const [name, w, h, top, bottom, between] of PHONES) {
    if (!between || !name.startsWith('iPhone')) continue;
    const { edge, frame } = cameraLayout(w, h, { top, bottom });
    assert.equal(edge, Math.max(16, frame.x), name);
  }
});

test('a 4:3 camera picture never shows beside the video, on phones and tablets, upright and sideways', () => {
  const screens = [...PHONES.map(([name, w, h, top, bottom]) => [name, w, h, top, bottom] as const), ['tablet 600 x 960', 600, 960, 24, 0] as const, ['tablet 1000 x 1600', 1000, 1600, 24, 24] as const];
  for (const [name, a, b, top, bottom] of screens) {
    for (const [w, h] of [[a, b], [b, a]]) {
      const { frame: f } = cameraLayout(w, h, { top, bottom });
      const s = surroundWidth(f);
      // A 4:3 picture that covers the box: wider than it upright, taller than it sideways.
      const outX = w > h ? 0 : Math.min(f.x, (f.height * (3 / 4) - f.width) / 2);
      const outY = w > h ? Math.min(f.y, (f.width * (3 / 4) - f.height) / 2) : 0;
      assert.ok(s >= outX && s >= outY, `${name} ${w} x ${h}`);
      // And all the way to the edge of the screen.
      assert.ok(f.x - s <= 0 && f.y - s <= 0, `${name} ${w} x ${h}: edge`);
    }
  }
});

test('the video keeps its shape beside the add-on panel and never touches it', () => {
  const upright = finishFrame(cameraLayout(402, 874, { top: 62, bottom: 34 }), 402, 874, { top: 62, bottom: 34, left: 0 }, { width: 402, height: 212 });
  assert.deepEqual([upright.y, Math.round(upright.width), Math.round(upright.height)], [110, 297, 528]);
  assert.ok(Math.abs(upright.x + upright.width / 2 - 201) < 0.01);
  // A 16:9 phone, where the video usually fills the screen: under the header here.
  const small = finishFrame(cameraLayout(375, 667, { top: 20, bottom: 0 }), 375, 667, { top: 20, bottom: 0, left: 0 }, { width: 375, height: 178 });
  assert.ok(small.y === 68 && small.y + small.height <= 667 - 178 - 24 + 0.01);
  const side = finishFrame(cameraLayout(874, 402, { top: 0, bottom: 21 }), 874, 402, { top: 0, bottom: 21, left: 62 }, { width: 402, height: 402 });
  assert.ok(side.x >= 62 && side.x + side.width <= 874 - 402 - 24 + 0.01 && Math.abs(side.width / side.height - 16 / 9) < 0.01);
});
