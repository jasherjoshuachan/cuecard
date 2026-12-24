import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cleanScene, splitScript } from '../src/script.ts';

test('splits the sample script on Scene N headings', () => {
  const raw = readFileSync(new URL('../docs/brief/data/sample-script.txt', import.meta.url), 'utf8');
  const scenes = splitScript(raw);
  assert.equal(scenes.length, 8);
  assert.equal(scenes[0], 'I found the app behind a viral reel.');
  assert.equal(scenes[7], "Link's in my bio. Go make something.");
  assert.ok(scenes[6].split(/\s+/).length >= 50, 'scene 7 is the long one');
});

test('falls back to blank lines when there are no headings', () => {
  assert.deepEqual(splitScript('One.\n\nTwo.\n\n\nThree.'), ['One.', 'Two.', 'Three.']);
});

test('headings are case-insensitive and may end in a colon', () => {
  assert.deepEqual(splitScript('SCENE 1:\nHello\nscene 2.\nBye'), ['Hello', 'Bye']);
});

test('a script with no breaks is one scene', () => {
  assert.deepEqual(splitScript('Just one line'), ['Just one line']);
});

test('empty input gives no scenes, Windows line endings work', () => {
  assert.deepEqual(splitScript('   \n\n'), []);
  assert.deepEqual(splitScript('A\r\n\r\nB'), ['A', 'B']);
});

test('blank lines inside a headed scene are kept as single line breaks', () => {
  assert.deepEqual(splitScript('Scene 1\nLine a\n\nLine b'), ['Line a\nLine b']);
});

test('a scene typed in the card comes back unchanged when the whole script is edited', () => {
  const typed = ['One line', ' Two \n\n\nparts ', 'Above\nScene 9\nbelow', 'A\r\n\r\nB', 'Scene 2: a real line'];
  const scenes = typed.map(cleanScene);
  assert.deepEqual(scenes, ['One line', 'Two \nparts', 'Above\nbelow', 'A\nB', 'Scene 2: a real line']);
  // The whole-script editor shows the scenes like this.
  assert.deepEqual(splitScript(scenes.map((s, i) => `Scene ${i + 1}\n${s}`).join('\n\n')), scenes);
});

test('a scene with no words is empty', () => {
  for (const raw of ['', '  \n\n ', 'Scene 3']) assert.equal(cleanScene(raw), '');
});
