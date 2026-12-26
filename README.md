# Cuecard

A free, open-source camera for reading a script one scene at a time.

Paste a script. Cuecard splits it into scenes and shows one scene's words right under the lens.
Read it out loud as many times as you like (nothing records yet), tap record when you're ready,
then keep it, retake it, or move to the next scene. At the end, save the full video,
one scene, or a separate clip per scene to your camera roll.

No account, no cloud, no AI, no ads. Everything stays on your phone.
See the [privacy policy](docs/privacy.md).

## Features

- Scene-by-scene cue card: static text, no word tracking, scrolls by finger when a scene is long
- Tap the card to change a scene's words on the spot, and keep or remove the take it already has
- Rehearse, record, keep or retake, next
- Trim a take to the part worth keeping; the whole take stays, so a trim can be changed or undone
- Front and back camera, brightness, zoom (pinch or 0.5× / 1× / 2×), 1080p or 4K, 30 or 60 fps
- Safe-zone guides for Reels, TikTok, Shorts and LinkedIn (or all at once), YouTube in landscape
- Face band guide, adjustable text size, mirrored text for teleprompter glass
- Portrait and landscape
- Saves to Photos / Gallery what you pick: the full video, one scene, or a separate clip per scene
- Send to… hands the saved video to TikTok, Instagram or any other app in the phone's share menu

Splitting rules: a line like `Scene 1` (or `scene 2:`) starts a scene. With no such lines, blank
lines split the scenes.

Safe-zone lines for Reels, TikTok and Shorts follow each platform's own ad guide (checked Dec 2026).
LinkedIn and landscape YouTube are estimates.

## Build it

Requires Node (see `.node-version`), Xcode for iPhone, and the Android SDK (Java 17) for Android.

```bash
npm ci
npx expo run:ios       # simulator or a connected iPhone
npx expo run:android   # emulator or a connected Android phone
scripts/verify.sh      # typecheck + unit tests
```

The camera only works on a real phone. The simulator shows the layout with no camera feed.

## Licence

MIT. See `LICENSE`.
