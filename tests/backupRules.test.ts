import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { writeBackupRules, setBackupRules, VIDEO_FOLDERS, SAVE_FILES } = require('../plugins/withBackupRules.js');
const store = fs.readFileSync(new URL('../src/store.ts', import.meta.url), 'utf8');

test('the rules name the folders and files the app really uses', () => {
  assert.ok(store.includes("uiTest ? 'cuecard-uitest' : 'cuecard'"));
  for (const folder of VIDEO_FOLDERS) assert.ok(store.includes(`new Directory(root, '${path.basename(folder)}')`), folder);
  for (const file of SAVE_FILES) assert.ok(store.includes(`fileSet('${path.basename(file)}')`), file);
});

test('videos stay out of the cloud backup and scripts stay in', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cuecard-backup-'));
  try {
    const [cloud, android9, older] = writeBackupRules(root).map((f: string) => fs.readFileSync(f, 'utf8'));
    for (const folder of VIDEO_FOLDERS) {
      assert.ok(cloud.includes(`<exclude domain="file" path="${folder}"/>`), folder);
      assert.ok(older.includes(`<exclude domain="file" path="${folder}"/>`), folder);
    }
    // Any <include> would drop everything it does not name, and a device-transfer section would limit phone copies.
    assert.ok(!cloud.includes('<include') && !older.includes('<include') && !cloud.includes('device-transfer'));
    for (const file of SAVE_FILES) assert.ok(android9.includes(`<include domain="file" path="${file}"/>`), file);
    assert.ok(android9.includes('path="cuecard" requireFlags="deviceToDeviceTransfer"'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the app manifest points at both rule files', () => {
  const application = { $: { 'android:name': '.MainApplication', 'android:allowBackup': 'true' } as Record<string, string> };
  setBackupRules({ manifest: { application: [application] } });
  assert.equal(application.$['android:allowBackup'], 'true');
  assert.equal(application.$['android:dataExtractionRules'], '@xml/cuecard_data_extraction_rules');
  assert.equal(application.$['android:fullBackupContent'], '@xml/cuecard_backup_rules');
});
