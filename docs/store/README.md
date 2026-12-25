# Store art

Approval `store-art-a-2026-12-25`: Jasher picked direction A, "Taped card", of three drafts on 25 Dec 2026.
No person in the pictures (an object or a room), iPhone only.

- Background `#E8352B`, a white cue card with the headline, the real app screen under it. The app keeps red
  for the record button; the store art is the one place red is a background.
- Every app screen is a real capture, never redrawn. The banner is the app icon's shape: a card and a record button.
- Google Play: no "free", "best" or "new" and no "download now" in the pictures, headline at most 20% of a
  screenshot, no phone in the banner. Apple: no transparency.

| File | Size | Store |
|---|---|---|
| `play-1.png` to `play-5.png` | 1080x1920 | Google Play phone screenshots |
| `play-banner.png` | 1024x500 | Google Play feature graphic |
| `ios-1.png` to `ios-5.png` | 1206x2622 | App Store iPhone screenshots |

## Make them

1. Capture the five screens: `maestro test e2e/store-shots.yaml` on the Android emulator started with
   `-camera-back imagefile:<room photo>`, and
   `scripts/e2e-ios.sh <udid> -only-testing:CuecardUITests/StoreShotTests` on an iPhone pointed at a tidy room.
2. `python3 docs/store/make.py <folder with 1-ready.png ... 5-export.png> play|ios <output folder>` (needs Google Chrome
   and the Inter font: open licence, close to the draft's Apple font, which Apple limits to its own platforms).
