import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clipName, planScript } from '../src/project.ts';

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

test('clipName strips old full paths', () => {
  assert.equal(clipName('/var/mobile/Containers/Data/Application/X/Documents/cuecard/clips/s1.mp4'), 's1.mp4');
  assert.equal(clipName('s1.mp4'), 's1.mp4');
});
