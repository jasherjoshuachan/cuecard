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

# A microphone change between scenes: the second scene must be heard outside Apple's players too (ffmpeg).
snd() { ffmpeg -v error -y -f lavfi -i "color=c=$2:size=1920x1080:rate=30:duration=2" \
  -f lavfi -i "sine=frequency=440:sample_rate=$4:duration=$3" -map 0:v -map 1:a -ac "$5" \
  -c:v libx264 -pix_fmt yuv420p -c:a aac "$work/$1.mp4"; }
snd mono red 2 48000 1; snd stereo blue 2 44100 2; snd long1 red 2.3 48000 1; snd long2 blue 2.3 48000 1
db() { ffmpeg -nostdin -hide_banner -ss "$2" -t 1 -i "$1" -vn -af volumedetect -f null - 2>&1 | sed -n 's/.*mean_volume: \(.*\) dB/\1/p'; }
"$work/join" "$work/mics.mp4" "$work/mono.mp4" "$work/stereo.mp4" >/dev/null
v=$(db "$work/mics.mp4" 2.6)
check "microphone change: second scene has sound ($v dB)" "python3 -c 'import sys;assert float(sys.argv[1])>-40' '$v'"
# Sound that runs longer than the picture: no gap without a picture between the scenes.
"$work/join" "$work/long.mp4" "$work/long1.mp4" "$work/long2.mp4" >/dev/null
gap=$(ffprobe -v error -select_streams v -show_entries packet=pts_time -of csv=p=0 "$work/long.mp4" | tr -d , | sort -n | awk 'NR>1&&$1-p>m{m=$1-p}{p=$1}END{print m}')
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$work/long.mp4")
check "long sound: no gap in the picture (${gap}s), length follows the picture (${len}s)" "python3 -c 'import sys;g,l=map(float,sys.argv[1:]);assert g<0.05 and abs(l-4)<0.1' $gap $len"

"$work/join" "$work/silent.mp4" "$work/upright.mp4" "$work/upright.mp4" >/dev/null
check "no audio anywhere: no empty audio track" "! probe '$work/silent.mp4' | grep -q '\"codec_type\": \"audio\"'"

# A trimmed take starts and ends on the exact moment, not on the key frame before it. The clip has one key
# frame, at 0, and is red, then green from 0.7 s, then blue from 2.2 s.
ffmpeg -v error -y -f lavfi -i "color=c=red:size=1920x1080:rate=30:duration=0.7" -f lavfi -i "color=c=green:size=1920x1080:rate=30:duration=1.5" \
  -f lavfi -i "color=c=blue:size=1920x1080:rate=30:duration=0.8" -f lavfi -i "sine=frequency=440:duration=3" \
  -filter_complex "[0][1][2]concat=n=3:v=1[v]" -map "[v]" -map 3:a -c:v libx264 -g 300 -pix_fmt yuv420p -c:a aac "$work/rgb.mp4"
colours() { # every frame's colour in order, repeats dropped; edit lists ignored, as some upload sites do
  ffmpeg -v error -ignore_editlist 1 -i "$1" -vf scale=1:1 -f rawvideo -pix_fmt rgb24 - | python3 -c '
import sys
d=sys.stdin.buffer.read(); out=[]
for i in range(0,len(d),3):
    c="RGB"[max(range(3),key=lambda k:d[i+k])]
    if not out or out[-1]!=c: out.append(c)
print("".join(out))'
}
"$work/join" "$work/cut.mp4" "$work/rgb.mp4@0.7-2.2" >/dev/null
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$work/cut.mp4"); c=$(colours "$work/cut.mp4")
check "trimmed take: only the kept part is in the file ($c), length ${len}s" "[ '$c' = G ] && python3 -c 'import sys;assert abs(float(sys.argv[1])-1.5)<0.07' $len"
"$work/join" "$work/cut2.mp4" "$work/rgb.mp4@0.7-2.2" "$work/rgb.mp4" "$work/rgb.mp4@0-0.7" >/dev/null
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$work/cut2.mp4"); c=$(colours "$work/cut2.mp4")
check "trimmed and whole takes joined: in order ($c), length ${len}s" "[ '$c' = GRGBR ] && python3 -c 'import sys;assert abs(float(sys.argv[1])-5.2)<0.1' $len"
v=$(db "$work/cut2.mp4" 0.2)
check "trimmed take: sound kept ($v dB)" "python3 -c 'import sys;assert float(sys.argv[1])>-40' '$v'"
# The sound stops after 1 s, and the trim keeps only what comes after it.
ffmpeg -v error -y -f lavfi -i "color=c=red:size=1920x1080:rate=30:duration=3" -f lavfi -i "sine=frequency=440:duration=1" \
  -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -c:a aac "$work/quiet.mp4"
"$work/join" "$work/quietcut.mp4" "$work/quiet.mp4@2-3" >/dev/null || true
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$work/quietcut.mp4" || echo 0)
check "trim past the end of the sound: still saved (${len}s)" "python3 -c 'import sys;assert abs(float(sys.argv[1])-1)<0.07' $len"
# Eight trims in a row: the sound stays with the picture even in players that ignore edit lists.
many=(); for i in 1 2 3 4 5 6 7 8; do many+=("$work/rgb.mp4@0.71-1.24"); done
"$work/join" "$work/many.mp4" "${many[@]}" >/dev/null
drift=$(for s in v a; do ffprobe -v error -ignore_editlist 1 -select_streams $s -show_entries packet=duration_time -of csv=p=0 "$work/many.mp4" | tr -d , | awk '{t+=$1}END{print t}'; done | paste -sd' ' - | awk '{print $2-$1}')
check "eight trimmed takes: sound no longer than the picture (${drift}s over)" "python3 -c 'import sys;assert abs(float(sys.argv[1]))<0.1' $drift"
"$work/join" "$work/tagcut.mp4" "$work/tagged.mp4@0.5-1.5" >/dev/null
j=$(probe "$work/tagcut.mp4")
check "trimmed take with a rotation tag: upright 1080x1920" "python3 -c 'import json,sys;d=json.loads(sys.argv[1]);v=[s for s in d[\"streams\"] if s[\"codec_type\"]==\"video\"][0];assert (v[\"width\"],v[\"height\"])==(1080,1920),v' '$j'"

# A trimmed take keeps its frame rate, 4K at 60 too.
for size in 1080x1920 2160x3840; do
  ffmpeg -v error -y -f lavfi -i "color=c=red:size=$size:rate=60:duration=1" -c:v libx264 -preset ultrafast -pix_fmt yuv420p "$work/f60.mp4"
  "$work/join" "$work/f60cut.mp4" "$work/f60.mp4@0.2-0.8" >/dev/null
  fps=$(ffprobe -v error -select_streams v -show_entries stream=avg_frame_rate -of csv=p=0 "$work/f60cut.mp4")
  check "trimmed $size take at 60 fps: still 60 ($fps)" "[ '$fps' = 60/1 ]"
done

exit $fail
