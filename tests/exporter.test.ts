import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportRows, leftOutNote, saveClips } from '../src/exporter.ts';

const take = (n: number, duration?: number) => ({ text: `line ${n}`, takes: 1, clip: `${n}.mp4`, duration });
const empty = (n: number) => ({ text: `line ${n}`, takes: 0 });

test('the rows say what each choice saves and how long it runs', () => {
  assert.deepEqual(exportRows([take(1, 3.4), take(2, 62.2)], 1), [
    { kind: 'full', title: 'Full video', detail: 'All 2 scenes as one video', length: '1:06' },
    { kind: 'scene', title: 'This scene only', detail: 'Scene 2', length: '1:02', disabled: false },
    { kind: 'clips', title: 'Separate clips', detail: '2 clips, one per scene', length: '1:06' },
  ]);
});

test('scenes without a take are not counted, and the open scene cannot be saved without one', () => {
  const [full, scene, clips] = exportRows([take(1, 5), empty(2), take(3, 4)], 1);
  assert.equal(full.detail, '2 scenes as one video');
  assert.equal(full.length, '0:09');
  assert.equal(scene.detail, 'Scene 2 has no take yet');
  assert.equal(scene.length, undefined);
  assert.equal(scene.disabled, true);
  assert.equal(clips.detail, '2 clips, one per scene');
});

test('one take reads as one, and a take with no stored length shows no total', () => {
  const [full, scene, clips] = exportRows([take(1)], 0);
  assert.equal(full.detail, '1 scene');
  assert.equal(clips.detail, '1 clip');
  assert.deepEqual([full.length, scene.length, clips.length], [undefined, undefined, undefined]);
  assert.equal(exportRows([take(1, 5), take(2)], 0)[0].length, undefined);
});

test('the note names up to four scenes that are left out, then counts them', () => {
  assert.equal(leftOutNote([take(1), take(2)]), undefined);
  assert.equal(leftOutNote([take(1), empty(2)]), '1 of 2 scenes is recorded. Scene 2 is left out.');
  assert.equal(leftOutNote([take(1), empty(2), take(3), empty(4)]), '2 of 4 scenes are recorded. Scenes 2 and 4 are left out.');
  assert.equal(
    leftOutNote([take(1), take(2), empty(3), empty(4), empty(5)]),
    '2 of 5 scenes are recorded. Scenes 3, 4 and 5 are left out.',
  );
  assert.equal(leftOutNote([take(1), take(2), ...[3, 4, 5, 6, 7].map(empty)]), '2 of 7 scenes are recorded. The other 5 are left out.');
});

function setup() {
  const photos: string[] = [];
  const fail = { clip: '' };
  const save = async (c: string) => {
    if (c === fail.clip) throw new Error('clip');
    photos.push(c);
  };
  return { photos, fail, save };
}

test('trying again after a failure adds no second copies, and a later export saves everything again', async () => {
  const { photos, fail, save } = setup();
  const saved = new Set<string>();
  fail.clip = 'b';
  await assert.rejects(saveClips(['a', 'b'], saved, save));
  fail.clip = '';
  await saveClips(['a', 'b'], saved, save);
  assert.deepEqual(photos, ['a', 'b']);
  await saveClips(['a', 'b'], saved, save);
  assert.deepEqual(photos, ['a', 'b', 'a', 'b']);
});

test("another script's export does not forget what a failed one already saved", async () => {
  const { photos, fail, save } = setup();
  const saved = new Set<string>();
  fail.clip = 'b';
  await assert.rejects(saveClips(['a', 'b'], saved, save));
  fail.clip = '';
  await saveClips(['c'], saved, save);
  await saveClips(['a', 'b'], saved, save);
  assert.deepEqual(photos, ['a', 'c', 'b']);
});
