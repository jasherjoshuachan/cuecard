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

test('clipName strips old full paths', () => {
  assert.equal(clipName('/var/mobile/Containers/Data/Application/X/Documents/cuecard/clips/s1.mp4'), 's1.mp4');
  assert.equal(clipName('s1.mp4'), 's1.mp4');
});
