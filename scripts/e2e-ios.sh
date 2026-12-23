#!/usr/bin/env bash
# Runs the iPhone UI tests (e2e-ios/) on a connected, unlocked iPhone with Cuecard already installed.
#   CUECARD_TEAM=<your Apple team ID> scripts/e2e-ios.sh <device-udid> [-only-testing:CuecardUITests/RecordTests]
# Device UDIDs: xcrun devicectl list devices. One-time on the phone: Settings > Developer > Enable UI Automation.
set -euo pipefail
cd "$(dirname "$0")/.."

udid="${1:-}"
team="${CUECARD_TEAM:-}"
if [ -z "$udid" ] || [ -z "$team" ]; then
  echo "usage: CUECARD_TEAM=<team id> scripts/e2e-ios.sh <device-udid> [xcodebuild test options]" >&2
  exit 2
fi
shift

# CocoaPods ships the xcodeproj gem; its Homebrew wrapper names the gem folder.
pod_bin="$(command -v pod)" || { echo "e2e-ios: CocoaPods (pod) is needed" >&2; exit 2; }
gem_home="$(sed -n 's/^GEM_HOME="\([^"]*\)".*/\1/p' "$pod_bin")"

out=e2e-ios/build
rm -rf "$out/CuecardUITests.xcodeproj"
mkdir -p "$out"
GEM_HOME="${gem_home:-${GEM_HOME:-}}" ruby e2e-ios/gen.rb "$out"

set +e
xcodebuild test -project "$out/CuecardUITests.xcodeproj" -scheme CuecardUITests \
  -destination "id=$udid" -derivedDataPath "$out/dd" DEVELOPMENT_TEAM="$team" \
  -allowProvisioningUpdates -allowProvisioningDeviceRegistration "$@" > "$out/test.log" 2>&1
status=$?
set -e
grep -E "^Test Case .*(passed|failed)|error: |Testing failed|Executed [0-9]+ tests?" "$out/test.log" | grep -v "^ " || true
if [ $status -eq 0 ]; then echo "e2e-ios: PASS"; else echo "e2e-ios: FAIL (full log: $out/test.log)"; fi
exit $status
