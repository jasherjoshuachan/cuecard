#!/usr/bin/env bash
# Runs the iOS joiner (ClipJoin.swift) on macOS against generated clips. Needs swiftc + ffmpeg.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d "${TMPDIR:-/tmp}/cuecard-join.XXXXXX")"; trap 'rm -rf "$work"' EXIT
swiftc -O -suppress-warnings -o "$work/join" "$here/../ios/ClipJoin.swift" "$here/main.swift"

mk() { # name w h seconds audio(0/1) rotate(deg or "")
  local a=()
  [ "$5" = 1 ] && a=(-f lavfi -i "sine=frequency=440:duration=$4" -c:a aac -shortest)
  ffmpeg -v error -y -f lavfi -i "testsrc2=size=${2}x${3}:rate=30:duration=$4" "${a[@]}" \
    -c:v libx264 -pix_fmt yuv420p "$work/$1.raw.mp4"
  if [ -n "$6" ]; then # add a rotation tag without touching pixels, like an iPhone does
    ffmpeg -v error -y -display_rotation "$6" -i "$work/$1.raw.mp4" -c copy "$work/$1.mp4"
  else
    mv "$work/$1.raw.mp4" "$work/$1.mp4"
  fi
}
# Like an iPhone portrait take: landscape pixels plus a 90-degree rotation tag.
mk tagged 1920 1080 2 1 90; mk tagged2 1920 1080 3 1 90
mk upright 1080 1920 2 0 ""   # different: no tag, no audio
probe() { ffprobe -v error -show_entries stream=codec_type,width,height:stream_side_data=rotation:format=duration -of json "$1"; }
fail=0
check() { if eval "$2"; then echo "PASS $1"; else echo "FAIL $1"; fail=1; fi; }

"$work/join" "$work/same.mp4" "$work/tagged.mp4" "$work/tagged2.mp4" >/dev/null
j=$(probe "$work/same.mp4")
check "matching clips: duration is the sum (5s)" "python3 -c 'import json,sys;d=json.loads(sys.argv[1]);assert abs(float(d[\"format\"][\"duration\"])-5)<0.2' '$j'"
check "matching clips: copied as-is, rotation tag kept" "python3 -c 'import json,sys;d=json.loads(sys.argv[1]);v=[s for s in d[\"streams\"] if s[\"codec_type\"]==\"video\"][0];assert (v[\"width\"],v[\"height\"])==(1920,1080) and abs(v[\"side_data_list\"][0][\"rotation\"])==90,v' '$j'"

"$work/join" "$work/mixed.mp4" "$work/tagged.mp4" "$work/upright.mp4" >/dev/null
j=$(probe "$work/mixed.mp4")
check "mixed clips: duration is the sum (4s)" "python3 -c 'import json,sys;d=json.loads(sys.argv[1]);assert abs(float(d[\"format\"][\"duration\"])-4)<0.2' '$j'"
check "mixed clips: upright 1080x1920 output, no tag" "python3 -c 'import json,sys;d=json.loads(sys.argv[1]);v=[s for s in d[\"streams\"] if s[\"codec_type\"]==\"video\"][0];assert (v[\"width\"],v[\"height\"])==(1080,1920),v;assert not v.get(\"side_data_list\")' '$j'"
check "mixed clips: audio kept" "echo '$j' | grep -q '\"codec_type\": \"audio\"'"
# Frame from the tagged clip must be upright: testsrc2 is wider than tall only if rotated wrong.
ffmpeg -v error -y -ss 1 -i "$work/mixed.mp4" -frames:v 1 "$work/f1.png"
ffmpeg -v error -y -ss 3 -i "$work/mixed.mp4" -frames:v 1 "$work/f3.png"
# The tagged scene must turn the same way a player turns it (not upside down or mirrored).
ffmpeg -v error -y -ss 1 -i "$work/tagged.mp4" -frames:v 1 "$work/ref1.png"   # ffmpeg applies the tag
p() { ffmpeg -i "$1" -i "$2" -lavfi "[1]$3[r];[0][r]psnr" -f null - 2>&1 | sed -n 's/.*average:\([0-9.]*\).*/\1/p'; }
right=$(p "$work/f1.png" "$work/ref1.png" null); flip=$(p "$work/f1.png" "$work/ref1.png" "hflip,vflip"); mirror=$(p "$work/f1.png" "$work/ref1.png" hflip)
check "mixed clips: tagged scene turned the right way ($right dB vs upside-down $flip, mirrored $mirror)" "python3 -c 'import sys;r,f,m=map(float,sys.argv[1:]);assert r>f+5 and r>m+5' $right $flip $mirror"
[ -n "${KEEP_FRAMES:-}" ] && cp "$work/f1.png" "$work/f3.png" "$KEEP_FRAMES/"

"$work/join" "$work/silent.mp4" "$work/upright.mp4" "$work/upright.mp4" >/dev/null
check "no audio anywhere: no empty audio track" "! probe '$work/silent.mp4' | grep -q '\"codec_type\": \"audio\"'"

exit $fail
