# End-to-end flows

Maestro flows that drive the release build on an Android phone or emulator. Each flow starts from a
fresh install (app data cleared, camera and microphone allowed) and pastes the same 2-scene script, so
any flow can run on its own.

```bash
scripts/e2e.sh android/app/build/outputs/apk/release/app-release.apk   # install, then run all
scripts/e2e.sh e2e/05-countdown.yaml                                   # one flow, installed build
```

| Flow | Checks |
|------|--------|
| `01-launch` | No "Camera error" pop-up on a fresh launch, after Settings, after a zoom change or a relaunch |
| `02-record` | Retake, Keep, reading time, take length, the "Watch" button |
| `03-scripts` | New script, text size per script, Edit keeps takes, Copy, Delete, empty state |
| `04-volume-keys` | Volume keys start and stop recording only on the camera screen |
| `05-countdown` | Countdown setting, cancel, Watch disabled while counting, volume keys through the countdown |
| `06-export` | Every scene kept, then export of the clips and one joined video to Photos |

Notes:
- Android only for now. The iPhone simulator has no camera, and iOS labels differ ("DELETE" is "Delete").
- `helpers/wait-panel.yaml` waits about 5 s after a volume key: Android's volume panel swallows the next tap.
- `helpers/dismiss.yaml` taps away the emulator's occasional "Camera error" while the fake camera opens.
- Not wired into `scripts/verify.sh`: it needs a device and takes about 10 minutes.
