# Cuecard: agent notes

Scene-by-scene reading recorder for iPhone and Android. Expo (React Native, TypeScript) with
react-native-vision-camera v5. Read `BRIEF.md` first: it is the approved spec, tokens and scope.

## Expo has changed: do not trust training data

Expo ships breaking changes every SDK release. Before touching an Expo or React Native API, read the
`expo` major version in `package.json` and check the matching docs at
`https://docs.expo.dev/versions/v<major>.0.0/` (index: https://docs.expo.dev/llms.txt). Prefer the
installed type definitions in `node_modules/` over memory: expo-file-system (File/Directory/Paths) and
expo-media-library (`Asset.create`) both changed shape in SDK 58.

## Commands

```bash
npx expo install <package>   # always, so versions match the SDK
scripts/verify.sh            # typecheck + unit tests; run before every commit
npx expo run:ios             # build + run on simulator or a connected iPhone
npx expo run:android         # build + run on a connected Android phone or emulator
npx expo-doctor              # dependency and config checks
```

## Layout

- `App.tsx`: the one screen (permissions, camera, record and review flow, export).
- `src/`: pure logic (`script.ts` splitter, `safeZones.ts`, `frame.ts`, `store.ts`) and `components/`.
- `modules/clip-joiner/`: local native module that joins clips, cuts trimmed ones and makes filmstrip pictures. iOS logic is in `ios/ClipJoin.swift` (no Expo import) so `mac-test/run.sh` can run it on macOS against generated clips; Android uses Media3 Transformer.
- `modules/capture-buttons/`: volume buttons and Bluetooth remotes as a shutter. iOS uses AVCaptureEventInteraction (17.2+, only fires while a capture session runs); Android wraps the activity window's key callback, so no generated file changes.
- `modules/share-menu/`: the phone's own share menu with video files. Android gets the gallery copy's content URI (`Asset.id`); iPhone gets our own file (a whole take as a copy in the export folder), because Cuecard may only add to Photos. So on iPhone an export's files stay until the next export or start.
- `src/pro.ts`: the hook for an optional add-on in `modules/cuecard-pro/` (its own private repo, gitignored; clone it as a real folder). Everything must build and pass without it, and nothing about what it does goes in this repo. `plugins/withPro.js` applies its app config.
- `tests/`: Node's built-in test runner on the pure logic (`node --test tests/`).
- `e2e/`: Maestro flows (Android emulator, iOS simulator without camera). `e2e-ios/`: XCUITest for a real
  iPhone (record, volume keys, export), run with `scripts/e2e-ios.sh`; see its README.

## Rules

- Lightweight is a requirement: no account, network calls, analytics, ads, icon fonts or gesture libraries.
  Ask before adding any dependency.
- No Expo Router: it is a one-screen app with two modals.
- `ios/` and `android/` at the root are generated (`npx expo prebuild`). Never edit them; configure in
  `app.json` or a config plugin. The `modules/*/ios|android` folders are source and are committed.
- Builds are local (Xcode, Android SDK). No EAS cloud builds: they have a monthly cap.
- The preview fills a box with the recorded shape (`cameraLayout` in `src/frame.ts`) in `cover` mode, so the safe-zone
  guides map onto the recorded frame. Never give the camera a box of another shape.
- expo-file-system 58: `move()` and `write()` are async. Use `moveSync` / `writeSync` (or await) so a
  step finishes before the next one; never delete an old take until the new one is in place.
- Android cloud backup skips an app over 25 MB, so `plugins/withBackupRules.js` keeps videos out of it. New big files go in a folder
  listed there; new small settings files must be added to its Android 9 to 11 list.
- Store clip file names, not full paths: the iOS app folder can move on update or reinstall.
- An `AVAssetTrack` does not keep its `AVURLAsset` alive. Hold the assets until the export completes.
