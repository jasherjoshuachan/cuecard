import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { releaseManifest, writeReleaseManifest, REMOVED } = require('../plugins/withReleasePermissions.js');

test('release manifest removes the network, overlay and photo-reading permissions', () => {
  assert.deepEqual(REMOVED, [
    'android.permission.INTERNET',
    'android.permission.SYSTEM_ALERT_WINDOW',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.READ_MEDIA_IMAGES',
    'android.permission.READ_MEDIA_VIDEO',
    'android.permission.READ_MEDIA_AUDIO',
    'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
  ]);
  const xml: string = releaseManifest();
  for (const name of REMOVED) {
    assert.ok(xml.includes(`android:name="${name}" tools:node="remove"`), name);
  }
  assert.ok(xml.includes('xmlns:tools="http://schemas.android.com/tools"'));
});

test('writes the manifest to app/src/release under the Android project root', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cuecard-release-'));
  try {
    const file: string = writeReleaseManifest(root);
    assert.equal(file, path.join(root, 'app', 'src', 'release', 'AndroidManifest.xml'));
    assert.equal(fs.readFileSync(file, 'utf8'), releaseManifest());
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
