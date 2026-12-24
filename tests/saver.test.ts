import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSaver } from '../src/saver.ts';

function setup() {
  const s = { ok: true, saved: [] as string[], removed: [] as string[], alerts: 0 };
  const saver = createSaver<string>({
    save: (lib) => {
      if (s.ok) s.saved.push(lib);
      return s.ok;
    },
    remove: (clip) => s.removed.push(clip),
    onFail: () => s.alerts++,
  });
  return { s, saver };
}

test('a replaced take is deleted only after the save works, and only once', () => {
  const { s, saver } = setup();
  saver.discard('old.mp4');
  saver.discard(undefined);
  assert.deepEqual(s.removed, []);
  saver.save('v1');
  saver.save('v2');
  assert.deepEqual(s.removed, ['old.mp4']);
});

test('a failed save keeps the old take, warns once, and cleans up when a later save works', () => {
  const { s, saver } = setup();
  s.ok = false;
  saver.discard('old.mp4');
  saver.save('v1');
  saver.save('v2');
  assert.deepEqual(s.removed, []);
  assert.equal(s.alerts, 1);
  s.ok = true;
  saver.save('v3');
  assert.deepEqual(s.removed, ['old.mp4']);
});

test('retry saves again after a failure, warns if it still fails, and is idle otherwise', () => {
  const { s, saver } = setup();
  saver.save('v1');
  saver.retry('v1');
  assert.deepEqual(s.saved, ['v1']);
  s.ok = false;
  saver.save('v2');
  saver.retry('v2');
  assert.equal(s.alerts, 2);
  s.ok = true;
  saver.retry('v2');
  assert.deepEqual(s.saved, ['v1', 'v2']);
});
