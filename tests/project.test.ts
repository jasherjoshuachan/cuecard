import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clipName, clipsIn, editScene, openVersion, planScript, sameWords, versionedScene, versionsOf } from '../src/project.ts';

const old = [
  { text: 'One', clip: 'a.mp4', takes: 1 },
  { text: 'Two', clip: 'b.mp4', takes: 2 },
  { text: 'Three', takes: 0 },
];

test('same script keeps every take', () => {
  const { scenes, dropped } = planScript(old, ['One', 'Two', 'Three']);
  assert.deepEqual(scenes, old);
  assert.deepEqual(dropped, []);
});

test('editing one recorded scene drops only that take', () => {
  const { scenes, dropped } = planScript(old, ['One', 'Two, changed', 'Three', 'Four']);
  assert.equal(scenes[0].clip, 'a.mp4');
  assert.equal(scenes[1].clip, undefined);
  assert.equal(scenes[3].takes, 0);
  assert.deepEqual(dropped, ['b.mp4']);
});

test('removing scenes drops their takes', () => {
  assert.deepEqual(planScript(old, ['One']).dropped, ['b.mp4']);
});

const recorded = ['A', 'B', 'C'].map((text) => ({ text, clip: `${text}.mp4`, takes: 1 }));
const clips = (texts: string[], from = recorded) => planScript(from, texts).scenes.map((s) => s.clip);

test('a scene added, removed or moved around them leaves the other takes alone', () => {
  assert.deepEqual(clips(['New', 'A', 'B', 'C']), [undefined, 'A.mp4', 'B.mp4', 'C.mp4']);
  assert.deepEqual(clips(['A', 'New', 'B', 'C']), ['A.mp4', undefined, 'B.mp4', 'C.mp4']);
  assert.deepEqual(clips(['C', 'A', 'B']), ['C.mp4', 'A.mp4', 'B.mp4']);
  assert.deepEqual(planScript(recorded, ['New', 'A', 'B', 'C']).dropped, []);
  assert.deepEqual(planScript(recorded, ['B', 'C']).dropped, ['A.mp4']);
});

test('scenes with the same words keep their own takes, and no take is used twice', () => {
  const twins = [
    { text: 'Hi', clip: '1.mp4', takes: 1 },
    { text: 'Mid', clip: '2.mp4', takes: 1 },
    { text: 'Hi', clip: '3.mp4', takes: 1 },
  ];
  assert.deepEqual(clips(['Hi', 'Mid', 'Hi'], twins), ['1.mp4', '2.mp4', '3.mp4']);
  assert.deepEqual(clips(['New', 'Hi', 'Mid', 'Hi'], twins), [undefined, '1.mp4', '2.mp4', '3.mp4']);
  assert.deepEqual(clips(['Hi', 'Hi', 'Hi', 'Hi'], twins), ['1.mp4', undefined, '3.mp4', undefined]);
});

test('takes of a repeated line never swap when scenes are added or removed above them', () => {
  const scene = (text: string, clip: string) => ({ text, clip, takes: 1 });
  const hooks = [scene('Hook', 'open'), scene('X', 'x'), scene('Hook', 'close')];
  assert.deepEqual(clips(['N1', 'N2', 'Hook', 'X', 'Hook'], hooks), [undefined, undefined, 'open', 'x', 'close']);
  const added = [scene('N1', 'n1'), scene('N2', 'n2'), ...hooks];
  assert.deepEqual(clips(['Hook', 'X', 'Hook'], added), ['open', 'x', 'close']);
  const twins = [scene('Hi', 'first'), scene('Hi', 'second')];
  assert.deepEqual(clips(['New', 'Hi', 'Hi'], twins), [undefined, 'first', 'second']);
});

test('a take never lands on a scene with other words', () => {
  assert.deepEqual(clips(['X', 'Y']), [undefined, undefined]);
  assert.deepEqual(clips(['A', 'X', 'Y']), ['A.mp4', undefined, undefined]);
  assert.deepEqual(planScript(recorded, ['X', 'Y']).dropped, ['A.mp4', 'B.mp4', 'C.mp4']);
});

test('when one of two identical scenes goes, the recorded one stays', () => {
  const twins = [{ text: 'Hi', takes: 0 }, { text: 'Hi', clip: 'take', takes: 1 }];
  assert.deepEqual(planScript(twins, ['Hi']), { scenes: [twins[1]], dropped: [], lost: 0 });
});

test('clipName strips old full paths', () => {
  assert.equal(clipName('/var/mobile/Containers/Data/Application/X/Documents/cuecard/clips/s1.mp4'), 's1.mp4');
  assert.equal(clipName('s1.mp4'), 's1.mp4');
});

test('editing one scene in the card leaves every other scene alone', () => {
  const kept = editScene(old, 1, 'Two, changed', true);
  assert.deepEqual(kept, [old[0], { text: 'Two, changed', clip: 'b.mp4', takes: 2 }, old[2]]);
  // The kept take now belongs to the new words, also when the whole script is edited later.
  assert.deepEqual(planScript(kept, ['One', 'Two, changed', 'Three']), { scenes: kept, dropped: [], lost: 0 });
  assert.deepEqual(editScene(old, 1, 'Two, changed', false), [old[0], { text: 'Two, changed', takes: 0 }, old[2]]);
});

test('editing a scene to the same words as another does not swap their takes', () => {
  const twins = editScene(recorded, 2, 'A', true);
  assert.deepEqual(twins.map((s) => s.clip), ['A.mp4', 'B.mp4', 'C.mp4']);
  assert.deepEqual(clips(['A', 'B', 'A'], twins), ['A.mp4', 'B.mp4', 'C.mp4']);
});

test('only spacing changed means the same words', () => {
  assert.equal(sameWords('One two', ' One\ntwo '), true);
  assert.equal(sameWords('One two', 'One, two'), false);
});

const take = (text: string, clip?: string) => ({ text, takes: clip ? 1 : 0, ...(clip && { clip }) });
const three = [take('A', 'a.mp4'), take('B'), take('C', 'c.mp4')];

test('any version of a scene can be opened and they stay in order; one alone is a plain scene', () => {
  for (const at of [0, 1, 2]) {
    const scene = openVersion(three, at);
    assert.equal(scene.text, three[at].text);
    assert.deepEqual(versionsOf(scene), three);
    assert.deepEqual(clipsIn(scene).sort(), ['a.mp4', 'c.mp4']);
  }
  assert.deepEqual(openVersion([three[0]], 0), three[0]);
});

test('new words for a scene leave the takes of its other versions alone', () => {
  const old = [openVersion(three, 0), take('Two', 'two.mp4')];
  const edited = editScene(old, 0, 'A2', false);
  assert.deepEqual(versionsOf(edited[0]), [take('A2'), three[1], three[2]]);
  const pasted = planScript(old, ['A2', 'Two']);
  assert.deepEqual(versionsOf(pasted.scenes[0]), [take('A2'), three[1], three[2]]);
  assert.deepEqual(pasted.dropped, ['a.mp4']);
});

test('pasting the words of another version opens it, and removing the scene drops every take', () => {
  const old = [openVersion(three, 0), take('Two', 'two.mp4')];
  const back = planScript(old, ['C', 'Two']);
  assert.deepEqual([back.scenes[0].clip, back.dropped], ['c.mp4', []]);
  assert.deepEqual(versionsOf(back.scenes[0]), three);
  assert.deepEqual(planScript(old, ['Two']).dropped, ['a.mp4', 'c.mp4']);
  assert.deepEqual(planScript(old, ['New', 'A', 'Two']).dropped, []);
});

test('only one scene can have versions, also after a new first scene is put above it', () => {
  assert.equal(versionedScene([take('One'), take('Two')]), 0);
  const { scenes } = planScript([openVersion(three, 0), take('Two')], ['New', 'A', 'Two']);
  assert.equal(versionedScene(scenes), 1);
});

test('other versions never move to a scene that is not theirs: when unclear, their takes count as dropped', () => {
  const old = [openVersion(three, 0), take('Two', 'two.mp4')];
  const where = (texts: string[]) => planScript(old, texts).scenes.map((s) => !!s.others);
  assert.deepEqual(where(['A2', 'Two', 'More']), [true, false, false]);
  assert.deepEqual(where(['A2', 'Two edited']), [true, false]);
  for (const texts of [['New', 'A2', 'Two'], ['Two edited']]) {
    assert.ok(!where(texts).includes(true));
    assert.deepEqual(planScript(old, texts).dropped.slice(0, 2), ['a.mp4', 'c.mp4']);
  }
  const middle = [take('One'), openVersion(three, 1), take('Two')];
  assert.deepEqual(planScript(middle, ['One', 'B2', 'Two']).dropped, []);
});

test('other versions with words but no take are counted before a paste removes them', () => {
  const lost = (old: ReturnType<typeof openVersion>[], texts: string[]) => planScript(old, texts).lost;
  const old = [openVersion(three, 0), take('Two')];
  // B has no take; A and C have one and are in `dropped`.
  assert.equal(lost(old, ['New', 'A2', 'Two']), 1);
  assert.equal(lost(old, ['Two']), 1);
  assert.equal(lost(old, ['A2', 'Two']), 0);
  assert.equal(lost(old, ['A', 'Two', 'More']), 0);
  // The words are still in the script, as a scene of their own.
  assert.equal(lost(old, ['B', 'New', 'Two']), 0);
  // The open words are in the text the user edits, so changing them is no surprise.
  assert.equal(lost([take('One'), take('Two')], ['Two']), 0);
});
