import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeScript, byRecent, duplicateScript, fromLegacy, normalize, removeScript, restoreWaiting, type Script, titleFor } from '../src/library.ts';

const script = (id: string, updated: number, extra: Partial<Script> = {}): Script => ({
  id,
  title: '',
  scenes: [{ text: 'Hello there', takes: 0 }],
  current: 0,
  textSize: 22,
  updated,
  ...extra,
});

test('legacy save becomes the first script, keeping takes and text size', () => {
  const lib = fromLegacy(
    { scenes: [{ text: 'One', clip: 'a.mp4', takes: 1 }], current: 0, settings: { fps: 60, scriptSize: 28 } },
    22,
    'x',
    5,
  );
  assert.equal(lib.active, 'x');
  assert.deepEqual(lib.settings, { fps: 60 });
  assert.equal(lib.scripts[0].textSize, 28);
  assert.equal(lib.scripts[0].scenes[0].clip, 'a.mp4');
});

test('empty legacy save gives an empty library', () => {
  const lib = fromLegacy({ scenes: [], current: 0, settings: { fps: 30 } }, 22, 'x', 5);
  assert.deepEqual(lib.scripts, []);
  assert.equal(lib.active, '');
  assert.equal(activeScript(lib), undefined);
});

test('legacy save without a text size uses the default', () => {
  const lib = fromLegacy({ scenes: [{ text: 'One', takes: 0 }], current: 0, settings: {} }, 22, 'x', 5);
  assert.equal(lib.scripts[0].textSize, 22);
});

test('title: typed title wins, else first six words, else Untitled', () => {
  assert.equal(titleFor({ title: '  Launch reel ', scenes: [] }), 'Launch reel');
  assert.equal(titleFor({ title: '', scenes: [{ text: 'Short one', takes: 0 }] }), 'Short one');
  assert.equal(
    titleFor({ title: '', scenes: [{ text: 'one two three\nfour five six seven', takes: 0 }] }),
    'one two three four five six…',
  );
  assert.equal(titleFor({ title: '', scenes: [] }), 'Untitled script');
});

test('removing the active script switches to the newest one and returns its clips', () => {
  const lib = {
    active: 'b',
    scripts: [
      script('a', 1),
      script('b', 3, { scenes: [{ text: 'x', clip: 'b1.mp4', takes: 1 }, { text: 'y', takes: 0 }] }),
      script('c', 2),
    ],
    settings: {},
  };
  const { lib: next, dropped } = removeScript(lib, 'b');
  assert.equal(next.active, 'c');
  assert.deepEqual(next.scripts.map((s) => s.id), ['a', 'c']);
  assert.deepEqual(dropped, ['b1.mp4']);
});

test('removing another script keeps the active one', () => {
  const { lib } = removeScript({ active: 'a', scripts: [script('a', 1), script('b', 2)], settings: {} }, 'b');
  assert.equal(lib.active, 'a');
});

test('removing the last script leaves an empty library', () => {
  const { lib } = removeScript({ active: 'a', scripts: [script('a', 1)], settings: {} }, 'a');
  assert.equal(lib.active, '');
  assert.deepEqual(lib.scripts, []);
});

test('normalize fixes a missing active id and out-of-range scene positions', () => {
  const lib = normalize({ active: 'gone', scripts: [script('a', 1, { current: 9 }), script('b', 4)], settings: {} });
  assert.equal(lib.active, 'b');
  assert.equal(lib.scripts[0].current, 0);
});

test('list is newest first', () => {
  assert.deepEqual(byRecent([script('a', 1), script('b', 3), script('c', 2)]).map((s) => s.id), ['b', 'c', 'a']);
});

test('duplicateScript copies the words and text size, not the takes, and makes it newest', () => {
  const src = script('a', 1, {
    title: 'Intro',
    textSize: 28,
    current: 1,
    scenes: [
      { text: 'One', takes: 2, clip: 'x.mp4', duration: 4 },
      { text: 'Two', takes: 0 },
    ],
  });
  const lib = { active: 'a', scripts: [src], settings: {} };
  const next = duplicateScript(lib, 'a', 'b', 50);
  assert.equal(next.active, 'a');
  assert.equal(next.scripts.length, 2);
  const copy = next.scripts[1];
  assert.deepEqual(copy, {
    id: 'b',
    title: 'Intro (copy)',
    scenes: [
      { text: 'One', takes: 0 },
      { text: 'Two', takes: 0 },
    ],
    current: 0,
    textSize: 28,
    updated: 50,
  });
  assert.equal(byRecent(next.scripts)[0].id, 'b');
  assert.equal(next.scripts[0], src);
});

test('duplicateScript names an untitled copy after its first words', () => {
  const lib = { active: 'a', scripts: [script('a', 1)], settings: {} };
  assert.equal(duplicateScript(lib, 'a', 'b', 2).scripts[1].title, 'Hello there (copy)');
});

test('duplicateScript with an unknown id changes nothing', () => {
  const lib = { active: 'a', scripts: [script('a', 1)], settings: {} };
  assert.equal(duplicateScript(lib, 'zz', 'b', 2), lib);
});

test('a take still waiting for Keep or Retake reopens on its own scene', () => {
  const scenes = [{ text: 'x', takes: 0 }, { text: 'y', clip: 'old.mp4', takes: 1 }];
  const waiting = { clip: 'new.mp4', script: 'b', scene: 1, duration: 4 };
  const lib = { active: 'a', scripts: [script('a', 2), script('b', 1, { scenes })], settings: {}, waiting };
  const back = restoreWaiting(lib, () => true);
  assert.equal(back.active, 'b');
  assert.equal(back.scripts[1].current, 1);
  assert.deepEqual(back.waiting, waiting);

  const forgets = (l: typeof lib, exists = true) => {
    const out = restoreWaiting(l, () => exists);
    assert.equal(out.waiting, undefined);
    assert.equal(out.active, 'a');
  };
  forgets(lib, false); // the file is gone
  forgets({ ...lib, waiting: { ...waiting, script: 'gone' } });
  forgets({ ...lib, waiting: { ...waiting, scene: 9 } });
  forgets({ ...lib, waiting: { ...waiting, clip: 'old.mp4' } }); // already kept
});

test('other versions of a scene: a copy takes only their words, a deleted script drops all their takes', () => {
  const scenes = [{ text: 'x', takes: 1, clip: 'x.mp4', others: [{ text: 'y', takes: 2, clip: 'y.mp4', duration: 3 }], at: 1 }];
  const lib = { active: 'a', scripts: [script('a', 1, { scenes })], settings: {} };
  assert.deepEqual(duplicateScript(lib, 'a', 'b', 2).scripts[1].scenes, [{ text: 'x', takes: 0, others: [{ text: 'y', takes: 0 }], at: 1 }]);
  assert.deepEqual(removeScript(lib, 'a').dropped, ['x.mp4', 'y.mp4']);
});
