import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { releaseManifest, REMOVED } = require('../plugins/withReleasePermissions.js');

test('release manifest removes INTERNET and SYSTEM_ALERT_WINDOW', () => {
  assert.deepEqual(REMOVED, ['android.permission.INTERNET', 'android.permission.SYSTEM_ALERT_WINDOW']);
  const xml: string = releaseManifest();
  for (const name of REMOVED) {
    assert.match(xml, new RegExp(`android:name="${name}" tools:node="remove"`));
  }
  assert.match(xml, /xmlns:tools="http:\/\/schemas.android.com\/tools"/);
});
