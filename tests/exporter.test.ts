import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportRows, leftOutNote, savedRow, saveVideos, singleTakes, someSaved, type Take, takesOf, type Video } from '../src/exporter.ts';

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

const clips = (...names: string[]): Video[] => names.map((clip) => [{ clip }]);

function setup() {
  const photos: string[] = [];
  const fail = { clip: '' };
  const save = async ([{ clip }]: Video) => {
    if (clip === fail.clip) throw new Error('clip');
    photos.push(clip);
    return `photos/${clip}`;
  };
  const again = async (_: Video, was: string) => was;
  return { photos, fail, save, again };
}

test('trying again after a failure adds no second copies, and a later export saves everything again', async () => {
  const { photos, fail, save, again } = setup();
  const saved = new Map<string, string>();
  fail.clip = 'b';
  await assert.rejects(saveVideos(clips('a', 'b'), saved, save, again));
  fail.clip = '';
  await saveVideos(clips('a', 'b'), saved, save, again);
  assert.deepEqual(photos, ['a', 'b']);
  await saveVideos(clips('a', 'b'), saved, save, again);
  assert.deepEqual(photos, ['a', 'b', 'a', 'b']);
});

test("another script's export does not forget what a failed one already saved", async () => {
  const { photos, fail, save, again } = setup();
  const saved = new Map<string, string>();
  fail.clip = 'b';
  await assert.rejects(saveVideos(clips('a', 'b'), saved, save, again));
  fail.clip = '';
  await saveVideos(clips('c'), saved, save, again);
  await saveVideos(clips('a', 'b'), saved, save, again);
  assert.deepEqual(photos, ['a', 'c', 'b']);
});

test('a take trimmed again after a failed try is saved again', async () => {
  const { photos, fail, save, again } = setup();
  const saved = new Map<string, string>();
  const cut = (end: number): Video => [{ clip: 'a', trim: { start: 1, end } }];
  fail.clip = 'b';
  await assert.rejects(saveVideos([cut(4), [{ clip: 'b' }]], saved, save, again));
  assert.equal(someSaved([cut(4)], saved), true);
  assert.equal(someSaved([cut(3)], saved), false);
  fail.clip = '';
  await saveVideos([cut(3), [{ clip: 'b' }]], saved, save, again);
  assert.deepEqual(photos, ['a', 'a', 'b']);
});

test('a finished export forgets a take saved whole before it was trimmed', async () => {
  const { photos, fail, save, again } = setup();
  const saved = new Map<string, string>();
  fail.clip = 'b';
  await assert.rejects(saveVideos(clips('a', 'b'), saved, save, again));
  fail.clip = '';
  await saveVideos([[{ clip: 'a', trim: { start: 1, end: 4 } }], [{ clip: 'b' }]], saved, save, again);
  assert.equal(saved.size, 0);
  await saveVideos(clips('a', 'b'), saved, save, again); // the trim undone
  assert.deepEqual(photos, ['a', 'a', 'b', 'a', 'b']);
});

test('trimmed takes count and save only the kept part', () => {
  const trim = { start: 1, end: 4 };
  const scenes = [{ ...take(1, 9), trim }, take(2, 5), empty(3)];
  assert.deepEqual(exportRows(scenes, 0).map((r) => r.length), ['0:08', '0:03', '0:08']);
  assert.deepEqual(takesOf(scenes), [{ clip: '1.mp4', trim }, { clip: '2.mp4', trim: undefined }]);
});

test('the panel after a save names what was saved, with its length when known', () => {
  const scenes = [take(1, 5), take(2, 6)];
  assert.deepEqual(savedRow(exportRows(scenes, 1), 'full'), { title: 'Full video', detail: 'All 2 scenes as one video, 0:11' });
  assert.deepEqual(savedRow(exportRows(scenes, 1), 'scene'), { title: 'This scene only', detail: 'Scene 2, 0:06' });
  assert.deepEqual(savedRow(exportRows(scenes, 1), 'clips'), { title: 'Separate clips', detail: '2 clips, one per scene, 0:11' });
  assert.equal(savedRow(exportRows([take(1)], 0), 'full').detail, '1 scene');
});

test('a second try shares every clip in order, also the ones it did not save again', async () => {
  const { photos, fail, save } = setup();
  const saved = new Map<string, string>();
  fail.clip = 'c';
  await assert.rejects(saveVideos(clips('a', 'b', 'c'), saved, save, async (_, was) => was));
  fail.clip = '';
  const uris = await saveVideos(clips('a', 'b', 'c'), saved, save, async ([{ clip }], was) => (clip === 'b' ? 'cut again' : was));
  assert.deepEqual(uris, ['photos/a', 'cut again', 'photos/c']);
  assert.deepEqual(photos, ['a', 'b', 'c']);
});

test('a finish goes with each take, and a new finish or new words save it again after a failed try', async () => {
  const scenes = [take(1), empty(2)];
  assert.deepEqual(takesOf(scenes), [{ clip: '1.mp4', trim: undefined }]);
  assert.deepEqual(takesOf(scenes, 'x'), [{ clip: '1.mp4', trim: undefined, finish: 'x', text: 'line 1' }]);
  const saved = new Map<string, string>();
  const keep = async (t: Take) => {
    await saveVideos([[t], [{ clip: 'bad' }]], saved, async ([{ clip }]) => (clip === 'bad' ? Promise.reject(new Error('full')) : 'photo'), async () => 'again').catch(() => {});
    return [...saved.keys()].length;
  };
  assert.equal(await keep(takesOf(scenes, 'x')[0]), 1);
  assert.equal(await keep(takesOf(scenes, 'x')[0]), 1);
  assert.equal(await keep(takesOf(scenes, 'y')[0]), 2);
  assert.equal(await keep({ ...takesOf(scenes, 'y')[0], text: 'other' }), 3);
  await saveVideos([takesOf(scenes, 'y')], saved, async () => 'photo', async () => 'again');
  assert.equal(saved.size, 0);
});

test('several videos that share takes: a second try makes only the missing one, and single takes come once each', async () => {
  const { photos, save, again } = setup();
  const versions = [[take(1), take(3)], [take(2), take(3)]];
  assert.deepEqual(singleTakes(versions).map((t) => t.clip), ['1.mp4', '2.mp4', '3.mp4']);
  const videos = versions.map((v) => takesOf(v));
  const saved = new Map<string, string>();
  await assert.rejects(saveVideos(videos, saved, async (v, i) => (i === 1 ? Promise.reject(new Error('full')) : save(v)), again));
  assert.equal(someSaved(videos, saved), true);
  assert.deepEqual(await saveVideos(videos, saved, save, again), ['photos/1.mp4', 'photos/2.mp4']);
  assert.deepEqual(photos, ['1.mp4', '2.mp4']);
  assert.equal(saved.size, 0);
});

test('a row can say itself what was saved', () => {
  const said = { title: '2 videos', detail: 'x' };
  assert.equal(savedRow([{ kind: 'full', title: 'a', detail: 'b', saved: said }], 'full'), said);
});
