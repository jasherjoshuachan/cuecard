# Cuecard build brief

Approved by Jasher, 23 Dec 2026. Values marked (assumed) were not asked for directly; change them freely.

## Readiness gate

- [x] Every field below is filled. No blanks, no "TBD".
- [x] No field contains only an adjective.
- [x] At least 2 reference sources, with screenshots saved in `docs/brief/refs/` (local only, gitignored: third-party images).
- [x] At least 1 anti-reference, with a reason.
- [x] Real sample data on disk, longest realistic string included (`docs/brief/data/`).
- [x] Direction in one sentence (section 2).

---

## 1. Job

- **What the user does:** reads one scene, rehearses it out loud with nothing recording, records it, retakes or moves to the next scene, then exports.
- **Who / how often:** Jasher first, then anyone creating short videos. A few videos a week, 10 to 20 minutes a session.
- **Most important object on screen:** the current scene's words, sitting just under the front camera lens.
- **Source of the idea:** the SceneCut AI app seen in an Instagram reel (22 Dec 2026). Jasher's spec, same day: "the scene words are there ready before the shot is taken. There's a play/pause button that is pressed when I'm ready to record. Once I'm done with that scene, I can toggle to the next scene, practice speaking it loudly first before recording." Also: no word tracking, camera settings (brightness, front/back), safe-zone guides in portrait and landscape, "lightweight, and fast, not bloated".

### Version 1 scope (approved)

| Feature | Detail |
|---|---|
| Script in | Paste a whole script. Split on lines matching `Scene N` (case-insensitive) or, if there are none, on blank lines. Each scene can be edited after splitting |
| Scene card | Static text. No word tracking, no auto-scroll. Max 4 lines visible, then scrolls inside the card by finger |
| Rehearse | The default state: live preview, nothing recording |
| Record / stop | One button. Script shows on screen but is never in the saved video |
| After stop | Keep / Retake / Next. A retake replaces the clip; the old one is kept until Keep is tapped |
| Scene navigation | Back / next arrows plus "Scene 3 of 8". Dots: empty, recorded, retake pending |
| Camera | Front / back, exposure bias slider, zoom (pinch + 0.5x / 1x / 2x chips where the lens has them), 1080p or 4K, 30 or 60 fps |
| External mic | Uses whatever mic the phone routes (wired or wireless take over automatically). An in-app mic picker is version 2 (assumed) |
| Face band | Toggleable guide band where the face should sit. In portrait it ends at the safe-zone bottom line (the chosen guide, or "All" when guides are off), so the caption never covers the face (Jasher, 25 Dec 2026) |
| Safe zones | Toggleable. Pick one platform or "All" (section 4 table) |
| Orientation | Portrait and landscape. Rotating re-lays the card, guides and buttons |
| Output | Saved to Photos / Gallery, picked each time: the full video (every take joined), this scene only, or separate clips (one per scene). Then Send to… opens the phone's own share menu with it (section 5) |
| Not in v1 | Accounts, cloud, AI, captions, effects, music, in-app editor (trimming a take was added later, section 5), mic picker |

## 2. Direction (one sentence)

> The iPhone Camera app with a cue card taped under the lens: black full-bleed preview, controls only at the edges, one red button.

## 3. References

| Source | What to take from it |
|---|---|
| Apple Camera (iOS), https://support.apple.com/guide/iphone/camera-basics-iph263472f78/ios, `refs/apple-camera-basics.jpg` | Full-bleed preview; mode and zoom chips as small pills; one large red record button centred at the bottom; flip-camera button bottom right |
| Blackmagic Camera, https://apps.apple.com/us/app/blackmagic-camera/id6449580241, `refs/blackmagic-camera-appstore.jpg` | Pro settings (resolution, fps, exposure, guides) live in one settings sheet, not on the main screen. Do NOT copy its dense top HUD strip |
| SceneCut AI (reel by @richkuo7), `refs/scenecut-reel-frames.jpg` | "Scene N" header with back / next arrows; script at the top under the lens; "Keep your face in the clear band" guide; red record button |

**Anti-reference:** must not look like CapCut or BIGVU, because they stack toolbars on toolbars and add upsell pop-ups and sign-up walls: the opposite of "lightweight and fast".

## 4. Tokens

- Background / surface / border: `#000000` / `#141414` at 72% with background blur / `rgba(255,255,255,0.12)` 1px
- Text primary / secondary / muted: `#FFFFFF` / `#A1A1A6` / `#6E6E73`
- Accent (exactly one): `#FF3B30`, record button and recording timer only
- Semantic: success `#30D158` (scene recorded) / warning `#FFD60A` (retake pending; also the safe-zone lines at 60% opacity) / danger `#FF3B30` (shared with record, used only for errors in toasts)
- Font family, headings: system (SF Pro on iOS, Roboto on Android)
- Font family, body: system (same)
- Font family, numerals: SF Mono / Roboto Mono (timer, durations)
- Type scale: script 22px w600, line height 1.3, user-adjustable 18 to 32px · scene header 13px w600 · labels and chips 12px w500 · timer 15px mono w500
- Spacing scale: 8px base (4px allowed inside chips)
- Radius: script card 14px; chips and buttons full pill; record button circle 72px outer ring, 60px inner
- Shadow policy: none. Blurred translucent surfaces instead
- Scrim (header fade over a bright picture): black at 60% fading to 0%, top edge only
- Safe-zone lines: 1px `#FFD60A` at 60%; blocked area dimmed with black at 25%
- Touch targets: 44px minimum
- Camera layout in portrait (approval `camera-layout-1-2026-12-25`): header row 44px from the safe top; the video starts 4px under it, corners 16px; the record button's bottom is 8px above the bottom safe area and the video ends 12px above the button. Inside the video, 12px: script card to its top and sides, scene dots to its bottom, reading time to the dots. Header, video and button row share one side edge: the video's, never under 16px; on phones about 360px wide the two rows reach a little further out than the video, so nothing overlaps
- Buttons beside the video (black behind them): `#2C2C2E`
- Trimming in portrait: the video gets smaller (same top) so the 126px trim box fits under it, 12px below
- Scene dots pill: 12px inside the video's sides (16px clear of each screen edge where the video fills the screen); when the dots need more than one row they split evenly (13 is 7 + 6) and the pill takes the 14px card radius

### Safe-zone insets (fractions of the frame)

Source (checked 25 Dec 2026, approved by Jasher the same day, approval `safe-zones-official-2026-12-25`): each platform's own ad safe-zone guide, the only first-party numbers there are. They also leave room for ad labels and buttons, so they are a little wider than a normal post needs, and that is the safe side. TikTok: its In-Feed safe-zone file (Apr 2025, 720×1280: top 160, bottom 440, sides 80, a button column 120 wide over the lower 720). Shorts: Google's vertical overlay PNG, measured (1080×1920: top 288, bottom 672, left 48, right 192). Reels: Meta's Reels ad guidance (top 14%, bottom 35%, 6% each side), read through two third-party copies because Meta's page didn't load. LinkedIn and YouTube 16:9 are still the Aug 2026 estimates (no first-party numbers found).

| Guide | Aspect | Top | Bottom | Left | Right | Step (lower right) |
|---|---|---|---|---|---|---|
| Instagram Reels | 9:16 | 0.14 | 0.35 | 0.06 | 0.06 | none |
| TikTok | 9:16 | 0.125 | 0.344 | 0.111 | 0.111 | from 0.4375 down, right 0.278 |
| YouTube Shorts | 9:16 | 0.15 | 0.35 | 0.044 | 0.178 | none |
| LinkedIn | 9:16 | 0.04 | 0.11 | 0.03 | 0.03 | none |
| All portrait (max of each edge) | 9:16 | 0.15 | 0.35 | 0.111 | 0.178 | from 0.4375 down, right 0.278 |
| YouTube | 16:9 | 0.04 | 0.10 | 0.03 | 0.03 | none |

The step is drawn as part of the outline: the line steps in at that height and the column beside it is dimmed like the other edges.

## 5. Density

- Main screen holds exactly: top bar (scene header, arrows, settings gear), script card, preview with guides, bottom bar (zoom chips, record, flip), scene dots. Nothing else, except the microphone notice below.
- Camera layout (approved by Jasher 25 Dec 2026, option 1 of two mocks, approval `camera-layout-1-2026-12-25`): in portrait the video sits between the header and the button row, and no row of buttons crosses its edge. The scene label is centred on the screen and the flip camera button is a 44px circle. Where the full-width video already runs behind both rows (iPhones with a Home button, 16:9 Android phones) the buttons stay over it, as before: moving it up would shrink it to about 76%. The phone on its side is unchanged. This replaces "full-bleed preview" in sections 2 and 3 for portrait.
- Microphone notice (approved by Jasher 24 Dec 2026, option B of three mocks, approval `mic-notice-b-2026-12-24`): while the microphone is not allowed, a card under the script card with "Microphone is off" (header size, warning yellow), "Takes will have no sound." (label size) and an Open Settings pill. Hidden while recording or watching a take. In landscape, while the notice is up, the script card shows 2 lines and the reading time is hidden, so nothing touches.
- Save to Photos sheet (approved by Jasher 24 Dec 2026, option A of three mocks, approval `export-choice-a-2026-12-24`; he left the wording to us): ⤓ opens a sheet with three rows, Full video, This scene only and Separate clips, each with its length. A tap saves. A grey line on top says which scenes have no take (named up to four, then counted). No "both" row: tap ⤓ twice.
- After a save (approved by Jasher 26 Dec 2026, option B of two mocks, approval `send-to-b-2026-12-26`): a panel "Saved to Photos" with Done takes the place of the pop-up. One row says what was saved, with its length and a green check. Under it a white pill 48px high, "Send to…" with a share icon, and the grey line "Pick TikTok, Instagram or another app". The pill opens the phone's own share menu, for all three choices: no logins, no platform SDKs, and a copy is always in Photos. The panel stays open after sending, so the video can go to a second app, and after closing the share menu without sending; Done, a tap outside it or Android's Back closes it. Recording and the volume keys are locked behind it.
- Changing one scene's words (approved by Jasher 24 Dec 2026, option A of two mocks, approval `scene-edit-a-2026-12-24`): a tap on the script card turns it into a text field with a warning-yellow border, and Cancel and Save inside the card under a thin line. Solid `#141414` while typing, 4 lines at most, then it scrolls. With the phone on its side, where fewer than 2 lines would fit above the keyboard, Cancel and Save sit to the right of the words instead. Recording, the volume keys and every other button except zoom are locked, and the microphone notice is hidden. Save is off while there are no words. If the scene has a take and its words changed, it asks: "Scene N already has a take. You changed its words. Keep the take you recorded, or remove it and record again?" with Keep take, Remove take and Cancel.
- Trimming a take (approved by Jasher 24 Dec 2026, option A of three mocks, approval `trim-a-2026-12-24`): a Trim pill sits between Retake and Keep, and before Done when watching a saved take. It swaps the scene dots and buttons for a solid `#141414` box: a filmstrip 56px high (48px with the phone on its side) with two warning-yellow ends, a white playhead, and Cancel and Save under it (beside it with the phone on its side). Above it, the kept length "0:05.3 of 0:07.4". Dragging an end shows that exact picture; letting go plays the kept part on a loop. At least half a second is kept. The take's file stays whole, so a trim can be changed or undone; the cut is made when saving to Photos.
- Brightness is saved with the settings (Jasher, 25 Dec 2026: "Keep my brightness setting the same in every scene"): the value set in Settings stays for every scene and after the app closes; before, it went back to 0 on every start.
- Same look in every scene (approved by Jasher 25 Dec 2026, option A of three mocks, approval `same-look-a-2026-12-25`): a switch in the Settings sheet under Brightness, off by default. While it is on, a script's first take locks brightness (exposure time and ISO), colour (white balance) and, where the camera allows it, focus, and saves them with the script; its later takes use them, also after the app closes. The note under it says what it is doing; while a look is saved it reads "Look locked from this script’s first take" in warning yellow, with an Unlock pill that clears it so the next take locks again. A look belongs to the camera it was taken on: after switching camera the next take locks again. Turning the switch off forgets every saved look. The brightness buttons still work while locked. iPhone only: the camera library cannot lock on Android yet, so there the switch is greyed out with "Not available on this phone yet". The iPhone front camera has fixed focus and locks brightness and colour only (locking its focus crashes, found on the XR 25 Dec 2026).
- Settings note (approved the same day, approval `capture-note-2026-12-24`): one grey line under Resolution or Frame rate, only when the camera records less than picked, for example "This camera records 1080p".
- Script card: max 4 lines visible at 22px.
- Large text set on the phone (approved by Jasher 26 Dec 2026, from before and after pictures, approval `large-text-2026-12-26`): the script grows to 1.8 times at most and the card shows whole lines only: at least 3 upright; on its side as many as fit the usual height, so it stays clear of the controls. Pills, the microphone notice and the face-band label grow to 1.4 times at most, and the label stays on one line. Upright, from 1.3 times up, the notice's Open Settings pill goes under its words. At the largest size the card covers the top of the face band: the words matter more there. At normal size nothing changes, except on screens under 350px wide: 10px at the sides of the button row and zoom chips from 32px, so they stay clear of the record button (such a chip takes taps 36px wide, under the 44px rule: there is no room for more).
- Settings sheet fields: 9 (resolution, fps, exposure, same look, safe-zone guide, face band, text size, countdown, mirror text). Last row: Privacy policy, with an Open pill that opens `docs/privacy.md` on GitHub in the phone's browser (approved by Jasher 25 Dec 2026; both stores want the policy reachable inside the app).
- Charts: 0.

## 6. Data

- Sample script: `docs/brief/data/sample-script.txt` (8 scenes, our own words).
- Sample state: `docs/brief/data/sample-state.json` (derived from the script: 2 recorded, current scene 3).
- Longest realistic string: scene 7 of the sample script, 54 words (about 7 lines at 22px: tests card scrolling).
- Splitter rules: `^\s*scene\s+\d+\s*[:.\-]?\s*$` lines start a scene (case-insensitive); if no such line exists, blank lines split; empty scenes dropped; a script with no breaks becomes one scene.
- Empty state: no script yet. One "Paste script" button and a one-line hint.
- Loading state: camera starting. Black preview with the script card already shown.
- Error states: camera or mic permission denied (explain and link to Settings); storage full (stop recording, keep what was captured); export failed (keep clips, offer retry).

## 7. Constraints

- Stack: Expo (React Native, TypeScript) with `react-native-vision-camera` v5 (exposure bias, zoom and fps constraints confirmed in its docs, 22 Dec 2026). Joining clips: small native module, AVFoundation on iOS and Media3 Transformer on Android (planned, untested).
- Platforms: iPhone and Android. No iPad version for now (Jasher, 25 Dec 2026): it was never tested there, and Apple would want iPad screenshots. Minimum OS: iOS 17, Android 10 (assumed).
- Orientations: portrait and landscape.
- Dark mode: the app is always dark (camera UI).
- Lightweight: no account, no network calls, no analytics, no ads. Target install size under 40 MB (assumed). Cold start to live preview under 1.5 s on an iPhone 13 or newer (assumed).
- Accessibility floor: text contrast 4.5:1 or better on the blurred card; 44px targets; VoiceOver / TalkBack labels on every button.
- Repo: public, `jasherjoshuachan/cuecard`, MIT licence. Camera code may borrow from Textream (MIT) with credit.
- Distribution: Android APK (free). iPhone via Xcode free install (7-day re-sign) until a $99/yr Apple developer account is decided.

## 8. Done means

- [ ] Squint test: the script card and record button read first
- [ ] Greyscale test: the recorded / empty scene dots still read apart
- [ ] Runs on a real iPhone and a real Android phone, portrait and landscape
- [ ] Records 8 scenes from the sample script, retakes one, saves the full video and the 8 separate clips, all playable in Photos / Gallery
- [ ] Script is not in the saved video
- [ ] 4K60 recorded on a phone that supports it; fallback is shown when it doesn't
- [ ] Safe-zone lines match the inset table at both aspects
- [ ] One-sentence test: a stranger shown the screen says "a camera with a script card"
