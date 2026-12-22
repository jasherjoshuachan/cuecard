import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { splitScript } from '../src/script.ts';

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
