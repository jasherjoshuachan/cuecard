# Store art

Approval `store-art-dark-a-2026-12-25`: Jasher picked "A, dark and quiet" of three directions on 25 Dec 2026. It replaces the red
"Taped card" set. No person in the pictures (an object or a room), iPhone only.

- Background `#0A0A0B`. Two centred lines in Inter Display 600: white, then `#8E8E93`. One large phone with a thin `#3A3A3D` edge
  runs off the picture; on the last one it hangs from the top. The gap between phone and words is the same on every picture.
- Every app screen is a real capture, never redrawn; only the camera picture may be a stock photo. The banner is the app icon's shape: a card and a record button.
- Google Play: no "free", "best" or "new" and no "download now" in the pictures, headline at most 20% of a
  screenshot, no phone in the banner. Apple: no transparency.

| File | Size | Store |
|---|---|---|
| `play-1.png` to `play-5.png` | 1080x1920 | Google Play phone screenshots |
| `play-banner.png` | 1024x500 | Google Play feature graphic |
| `ios-1.png` to `ios-5.png` | 1206x2622 | App Store iPhone, medium display (required) |
| `ios-large-1.png` to `ios-large-5.png` | 1320x2868 | App Store iPhone, large display |

## Make them

1. Capture the five screens: `maestro test e2e/store-shots.yaml` on the Android emulator, and
   `scripts/e2e-ios.sh <udid> -only-testing:CuecardUITests/StoreShotTests/testStoreShots` on an iPhone or simulator.
   The iPhone pictures are in the newest `e2e-ios/build/dd/Logs/Test/*.xcresult`: `xcrun xcresulttool export attachments --path <it>
   --output-path <folder>`, then rename them to `1-ready.png` ... `5-export.png` (`manifest.json` lists which is which).
   The 25 Dec 2026 set shows a stock photo as the camera picture: "Living room (Unsplash)", CC0,
   https://commons.wikimedia.org/wiki/File:Living_room_(Unsplash).jpg, cropped to 9:16. A temporary local build put it where
   the camera preview goes and saved a still video of it as each take; everything over it is the app.
   The iPhone pictures came from the iPhone 17 simulator, which has no camera: the same local build, with the script and its
   takes put in the app's folder first. Don't use the emulator's
   own photo camera (`imagefile:`): its preview came out 3:4, not the 9:16 the app records.
2. `python3 docs/store/make.py <folder with 1-ready.png ... 5-export.png> play|ios|ios-large <output folder>` (needs Google Chrome
   and the Inter font: open licence, close to the draft's Apple font, which Apple limits to its own platforms).
