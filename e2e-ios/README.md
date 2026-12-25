# iPhone UI tests

XCUITest checks for what only a real iPhone can do: record, the volume-key shutter, Control Center during a
take, and export to Photos.
Maestro (`e2e/`) can't drive a physical iPhone, and the simulator has no camera.

They drive the installed app by its bundle ID from a separate test project, so the app's generated
`ios/` folder is never touched. `scripts/e2e-ios.sh` generates that project into `e2e-ios/build/`
(gitignored) with the `xcodeproj` gem CocoaPods already ships, then runs `xcodebuild test`.

## Run

1. Install a build of the app on the phone (see AGENTS.md). The tests need a build that has
   `src/testMode.ts`.
2. Once per phone: Settings › Developer › Enable UI Automation. Keep the phone unlocked; the first run may
   ask for the passcode.
3. Run it:

```bash
CUECARD_TEAM=<your Apple team ID> scripts/e2e-ios.sh <device-udid>
```

`xcrun devicectl list devices` lists UDIDs. Extra arguments go to `xcodebuild test`, for example
`-only-testing:CuecardUITests/VolumeKeyTests`. `StoreShotTests` (store pictures) and `TapLossProbe` only run when named this way.

## Notes

- "Timed out while enabling automation mode": the script retries once. If it fails again, look at the
  phone: iOS may want the passcode before it allows UI automation again, often after the phone sat idle.
- Your takes are safe. Each test launches the app with `-cuecardUITest 1`, which points it at its own data
  folder (`cuecard-uitest`) and empties that folder at launch.
- The phone must be ready: camera, microphone and Photos access already allowed for Cuecard, and enough
  free space that the app's low-storage warning doesn't appear (4K at 60 fps is the default). Either one
  stops a test at its first recording; the failure prints what was on screen.
- The last run's test clips stay in `cuecard-uitest` until the next run empties it.
- `ExportTests` adds two short clips and one full video to the phone's Photos each run. Delete them from
  Recents afterwards.
- With a free Apple team the test runner is rebuilt every run, but Xcode reuses its signing profile until
  that profile expires (7 days after it was made); the next run then asks for a new one
  (`-allowProvisioningUpdates`). The app on the phone has its own profile, which only a rebuild and
  reinstall replaces.
