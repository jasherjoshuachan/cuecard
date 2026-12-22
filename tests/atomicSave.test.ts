import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readAtomic, saveAtomic, type SaveFile } from '../src/atomicSave.ts';

// A fake disk that copies expo-file-system 58's native behaviour:
// moveSync points the moved object at its destination (FileSystemPath.swift, CopyMoveStrategy.kt),
// and moving a file onto itself throws.
function fakeDisk() {
  const disk = new Map<string, string>();
  class FakeFile implements SaveFile<FakeFile> {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    get exists() {
      return disk.has(this.uri);
    }
    writeSync(text: string) {
      disk.set(this.uri, text);
    }
    textSync() {
      const t = disk.get(this.uri);
      if (t === undefined) throw new Error(`missing ${this.uri}`);
      return t;
    }
    moveSync(to: FakeFile, opts: { overwrite: boolean }) {
      const dest = to.uri;
      if (dest === this.uri) throw new Error('cannot move a file onto itself');
      if (disk.has(dest) && !opts.overwrite) throw new Error('destination exists');
      disk.set(dest, this.textSync());
      disk.delete(this.uri);
      this.uri = dest;
    }
  }
  const make = (name: 'real' | 'tmp') => new FakeFile(name === 'real' ? 'project.json' : 'project.json.tmp');
  return { disk, make, FakeFile };
}

test('saving many times in a row works and keeps only the newest', () => {
  const { disk, make } = fakeDisk();
  for (let i = 1; i <= 5; i++) saveAtomic(make, `v${i}`);
  assert.equal(disk.get('project.json'), 'v5');
  assert.equal(disk.has('project.json.tmp'), false);
});

test('the fake catches the old bug: a reused temp object breaks on the second save', () => {
  const { make } = fakeDisk();
  const tmp = make('tmp');
  const reuse = () => tmp; // what the old code did
  const realOrReused = (n: 'real' | 'tmp') => (n === 'tmp' ? reuse() : make('real'));
  saveAtomic(realOrReused, 'v1');
  assert.throws(() => saveAtomic(realOrReused, 'v2'), /onto itself/);
});

test('read falls back to the temp file when the app died before the swap', () => {
  const { disk, make } = fakeDisk();
  assert.equal(readAtomic(make), null);
  disk.set('project.json.tmp', 'half-done');
  assert.equal(readAtomic(make), 'half-done');
  disk.set('project.json', 'real');
  assert.equal(readAtomic(make), 'real');
});
