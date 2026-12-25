// Strips permissions that Expo and React Native add but Cuecard never uses, from the release build only.
// Debug and dev-client builds keep INTERNET so Metro can load the bundle.
// Writes android/app/src/release/AndroidManifest.xml, which the Android manifest merger ranks above main.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const REMOVED = [
  'android.permission.INTERNET',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.ACCESS_NETWORK_STATE',
  // Cuecard only saves to Photos and never reads them. Google Play rejects apps that ask to read
  // photos and videos without needing to; saving needs no permission on Android 13 and later.
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.READ_MEDIA_AUDIO',
  'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
];

function releaseManifest(permissions = REMOVED) {
  const lines = permissions.map(
    (name) => `  <uses-permission android:name="${name}" tools:node="remove"/>`,
  );
  return [
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android"',
    '    xmlns:tools="http://schemas.android.com/tools">',
    ...lines,
    '</manifest>',
    '',
  ].join('\n');
}

// This plugin owns android/app/src/release/AndroidManifest.xml and overwrites it on every prebuild.
// Anything else a release-only manifest needs goes into releaseManifest() here, not into a second writer.
function writeReleaseManifest(platformProjectRoot) {
  const dir = path.join(platformProjectRoot, 'app', 'src', 'release');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'AndroidManifest.xml');
  fs.writeFileSync(file, releaseManifest());
  return file;
}

const withReleasePermissions = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      writeReleaseManifest(cfg.modRequest.platformProjectRoot);
      return cfg;
    },
  ]);

module.exports = withReleasePermissions;
module.exports.releaseManifest = releaseManifest;
module.exports.writeReleaseManifest = writeReleaseManifest;
module.exports.REMOVED = REMOVED;
