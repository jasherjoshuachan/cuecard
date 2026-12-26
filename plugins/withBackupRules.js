// Android's cloud backup skips an app completely once it holds more than 25 MB, so a few takes used to stop
// the scripts being backed up too. These rules send scripts and settings to the cloud and leave the videos
// out. Copying straight to a new phone has no such limit and still moves everything.
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

// Folders inside the app's files folder. They must match src/store.ts (a unit test checks).
const VIDEO_FOLDERS = ['cuecard/clips', 'cuecard/export'];
const SAVE_FILES = ['cuecard/library.json', 'cuecard/project.json'];

const HEAD = '<?xml version="1.0" encoding="utf-8"?>';
const excludes = (indent) => VIDEO_FOLDERS.map((p) => `${indent}<exclude domain="file" path="${p}"/>`);

const FILES = {
  // Android 12 and newer. No device-transfer section: Android then copies everything to a new phone.
  'xml/cuecard_data_extraction_rules.xml': [
    HEAD,
    '<data-extraction-rules>',
    '  <cloud-backup>',
    ...excludes('    '),
    '  </cloud-backup>',
    '</data-extraction-rules>',
  ],
  // Android 9 to 11: one rule set for both, so the whole folder is only included for a copy between phones.
  'xml-v28/cuecard_backup_rules.xml': [
    HEAD,
    '<full-backup-content>',
    ...SAVE_FILES.map((p) => `  <include domain="file" path="${p}"/>`),
    '  <include domain="file" path="cuecard" requireFlags="deviceToDeviceTransfer"/>',
    '</full-backup-content>',
  ],
  // Android 7 and 8 cannot tell the two apart, so the videos stay out of both.
  'xml/cuecard_backup_rules.xml': [HEAD, '<full-backup-content>', ...excludes('  '), '</full-backup-content>'],
};

function writeBackupRules(platformProjectRoot) {
  const res = path.join(platformProjectRoot, 'app', 'src', 'main', 'res');
  return Object.entries(FILES).map(([name, lines]) => {
    const file = path.join(res, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, [...lines, ''].join('\n'));
    return file;
  });
}

function setBackupRules(androidManifest) {
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
  app.$['android:dataExtractionRules'] = '@xml/cuecard_data_extraction_rules';
  app.$['android:fullBackupContent'] = '@xml/cuecard_backup_rules';
  return androidManifest;
}

const withBackupRules = (config) =>
  withDangerousMod(
    withAndroidManifest(config, (cfg) => {
      setBackupRules(cfg.modResults);
      return cfg;
    }),
    [
      'android',
      async (cfg) => {
        writeBackupRules(cfg.modRequest.platformProjectRoot);
        return cfg;
      },
    ],
  );

module.exports = withBackupRules;
module.exports.writeBackupRules = writeBackupRules;
module.exports.setBackupRules = setBackupRules;
module.exports.VIDEO_FOLDERS = VIDEO_FOLDERS;
module.exports.SAVE_FILES = SAVE_FILES;
