# iPhone UI tests

XCUITest checks for what only a real iPhone can do: record, the volume-key shutter and export to Photos.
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
`-only-testing:CuecardUITests/VolumeKeyTests`.

## Notes

- "Timed out while enabling automation mode": the script retries once. If it fails again, look at the
  phone: iOS may want the passcode before it allows UI automation again, often after the phone sat idle.
- Your takes are safe. Each test launches the app with `-cuecardUITest 1`, which points it at its own data
  folder (`cuecard-uitest`) and empties that folder at launch.
- The phone must be ready: camera, microphone and Photos access already allowed for Cuecard, and enough
  free space that the app's low-storage warning doesn't appear (4K at 60 fps is the default). Either one
  stops a test at its first recording; the failure prints what was on screen.
- The last run's test clips stay in `cuecard-uitest` until the next run empties it.
- `ExportTests` adds two short clips and one joined video to the phone's Photos each run. Delete them from
  Recents afterwards.
- With a free Apple team the test runner is re-signed on every run, so the 7-day expiry doesn't matter.
