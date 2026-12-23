#!/usr/bin/env bash
# End-to-end flows on a connected Android phone or emulator, with Maestro.
# Usage: scripts/e2e.sh [path/to/app.apk] [flow ...]
#   No APK: tests what is installed. No flows: runs every e2e/NN-*.yaml in order.
# Needs: adb, maestro, Java 17. Not part of verify.sh (it needs a device and takes ~10 minutes).
set -euo pipefail
cd "$(dirname "$0")/.."
APP=io.github.jasherjoshuachan.cuecard
ADB=${ADB:-$(command -v adb || echo /opt/homebrew/share/android-commandlinetools/platform-tools/adb)}
if [ -z "${JAVA_HOME:-}" ] && [ -d /opt/homebrew/opt/openjdk@17 ]; then
  export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home PATH=/opt/homebrew/opt/openjdk@17/bin:$PATH
fi
command -v maestro >/dev/null || { echo "e2e: maestro not found (https://maestro.mobile.dev)"; exit 2; }
[ "$("$ADB" get-state 2>/dev/null)" = device ] || { echo "e2e: no Android device connected"; exit 2; }

if [ $# -gt 0 ] && [[ "$1" == *.apk ]]; then
  echo "== install $1"; "$ADB" install -r "$1" >/dev/null; shift
fi
# Portrait, so the labels the flows tap are where they expect.
"$ADB" shell settings put system accelerometer_rotation 0
"$ADB" shell settings put system user_rotation 0

flows=("$@")
[ ${#flows[@]} -gt 0 ] || flows=(e2e/[0-9][0-9]-*.yaml)
failed=()
for f in "${flows[@]}"; do
  echo "== $f"
  if ! maestro test "$f"; then
    # Maestro's link to the emulator drops now and then (DeviceServerDied): one retry.
    echo "== retry $f"; maestro test "$f" || failed+=("$f")
  fi
done
"$ADB" shell pm clear "$APP" >/dev/null
if [ ${#failed[@]} -gt 0 ]; then echo "e2e: FAILED ${failed[*]}"; exit 1; fi
echo "e2e: PASS (${#flows[@]} flows)"
