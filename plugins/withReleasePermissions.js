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

const withReleasePermissions = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'release');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'AndroidManifest.xml'), releaseManifest());
      return cfg;
    },
  ]);

module.exports = withReleasePermissions;
module.exports.releaseManifest = releaseManifest;
module.exports.REMOVED = REMOVED;
