import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportClips } from '../src/exporter.ts';

function setup() {
  const photos: string[] = [];
  const fail = { clip: '', join: false, joined: false };
  const io = {
    saveClip: async (c: string) => {
      if (c === fail.clip) throw new Error('clip');
      photos.push(c);
    },
    join: async (cs: string[]) => {
      if (fail.join) throw new Error('join');
      return cs.join('+');
    },
    saveJoined: async (uri: string) => {
      if (fail.joined) throw new Error('joined');
      photos.push(uri);
    },
  };
  return { photos, fail, io };
}

test('saves the clips and one joined video; a single clip is not joined', async () => {
  const { photos, io } = setup();
  await exportClips(['a', 'b'], new Set(), io);
  assert.deepEqual(photos, ['a', 'b', 'a+b']);
  await exportClips(['c'], new Set(), io);
  assert.deepEqual(photos, ['a', 'b', 'a+b', 'c']);
});

test('trying again after any failure adds no second copies', async () => {
  for (const broken of [{ clip: 'b' }, { join: true }, { joined: true }]) {
    const { photos, fail, io } = setup();
    const saved = new Set<string>();
    Object.assign(fail, broken);
    await assert.rejects(exportClips(['a', 'b'], saved, io));
    Object.assign(fail, { clip: '', join: false, joined: false });
    await exportClips(['a', 'b'], saved, io);
    assert.deepEqual(photos, ['a', 'b', 'a+b']);
  }
});

test('a take recorded again after a failure is saved, and a later export saves everything again', async () => {
  const { photos, fail, io } = setup();
  const saved = new Set<string>();
  fail.join = true;
  await assert.rejects(exportClips(['a', 'b'], saved, io));
  fail.join = false;
  await exportClips(['a', 'b2'], saved, io);
  assert.deepEqual(photos, ['a', 'b', 'b2', 'a+b2']);
  await exportClips(['a', 'b2'], saved, io);
  assert.deepEqual(photos.slice(4), ['a', 'b2', 'a+b2']);
});

test("another script's export does not forget what a failed one already saved", async () => {
  const { photos, fail, io } = setup();
  const saved = new Set<string>();
  fail.join = true;
  await assert.rejects(exportClips(['a', 'b'], saved, io));
  fail.join = false;
  await exportClips(['c'], saved, io);
  await exportClips(['a', 'b'], saved, io);
  assert.deepEqual(photos, ['a', 'b', 'c', 'a+b']);
});
