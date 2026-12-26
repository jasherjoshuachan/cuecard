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
| `01-launch` | No "Camera error" pop-up after Settings, a zoom change or a relaunch |
| `02-record` | Retake, Keep, reading time, take length, the "Watch" button |
| `03-scripts` | New script, text size per script, Edit keeps takes, Copy, Delete, empty state |
| `04-volume-keys` | Volume keys start and stop recording only on the camera screen |
| `05-countdown` | Countdown setting, cancel, Watch disabled while counting, volume keys through the countdown |
| `06-export` | Save to Photos: the full video, this scene only, separate clips, the note when a scene has no take, and Send to… opening the share menu |
| `07-takes-safe` | A take under review survives closing the app; adding a scene above a recorded one keeps its take |
| `08-mic-off` | Microphone refused: the notice shows, hides during a take, and Settings names the resolution really recorded (needs a camera below 4K, like the emulator's) |
| `09-edit-scene` | Tapping the card: Cancel, Save, no words, everything locked while typing, and Keep take / Remove take when the scene has one |
| `10-trim` | Trimming a take before and after Keep: Cancel, half a second at least, the trim survives closing the app, saving a trimmed scene, undoing it |
| `11-eight-scenes` | The release check: the 8-scene sample script typed in, every scene recorded, scene 7 retaken, then the full video and the 8 separate clips saved |

**On a real phone, read this first.** Each flow wipes Cuecard's data (every script and take on the
phone, including takes never exported) and the run clears it again at the end. Flow 06 leaves 4 videos,
flow 10 leaves 1 and flow 11 leaves 9 in Photos each run. Rotation is locked to portrait during the run and put back afterwards. Use a test
phone or an emulator.

**On an emulator, start it with both cameras.** An AVD created with no front camera
(`hw.camera.front=none`) makes every recording flow fail with "No default FRONT Camera found". That's
the emulator, not the app. Pass the cameras on the command line:

```bash
$ANDROID_HOME/emulator/emulator -avd <your-avd> -camera-back virtualscene -camera-front emulated
```

Notes:
- Android only for now: the iPhone simulator has no camera, and `scripts/e2e.sh` and flow 04 (volume
  keys through `adb`) are Android-only. The checks match both platforms' labels so the flows can move to a
  real iPhone later: the scene header is "Scene 1 of 2" on screen but "Scene 1 of 2, 0 of 2 recorded" to
  VoiceOver, so flows match `Scene 1 of 2(, .*)?`; editor fields match Android's hint text or iOS's label
  (the regex `Title \(optional\)|Script title.*`). Maestro matches text ignoring case, so "DELETE" and
  "Delete" both match `DELETE`; the flows spell out `DELETE|Delete` only for the reader.
- `helpers/wait-panel.yaml` waits about 5 s after a volume key: Android's volume panel swallows the next tap.
- `helpers/dismiss.yaml` taps away the emulator's occasional "Camera error" while the fake camera opens,
  so the very first launch isn't checked for it.
- A flow is retried once only when Maestro loses the device (DeviceServerDied), never after a failed check.
- Not wired into `scripts/verify.sh`: it needs a device and takes about 10 minutes.
