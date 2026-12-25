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

# The store pictures and the tap probe are not checks: they only run when named.
case " $* " in
  *" -only-testing"*) ;;
  *) set -- "$@" -skip-testing:CuecardUITests/StoreShotTests -skip-testing:CuecardUITests/TapLossProbe ;;
esac

# CocoaPods ships the xcodeproj gem. Its Homebrew wrapper names the gem folder, and the pod script's
# first line names the Ruby those gems were built for.
pod_bin="$(command -v pod)" || { echo "e2e-ios: CocoaPods (pod) is needed" >&2; exit 2; }
gem_home="$(sed -n 's/^GEM_HOME="\([^"]*\)".*/\1/p' "$pod_bin")"
ruby_bin=ruby
if [ -n "$gem_home" ]; then
  export GEM_HOME="$gem_home"
  shebang="$(head -1 "$gem_home/bin/pod" 2>/dev/null | sed -n 's/^#!\([^ ]*ruby\)$/\1/p' || true)"
  [ -x "${shebang:-}" ] && ruby_bin="$shebang"
fi

out=e2e-ios/build
rm -rf "$out/CuecardUITests.xcodeproj"
mkdir -p "$out"
"$ruby_bin" e2e-ios/gen.rb "$out"

run_tests() {
  xcodebuild test -project "$out/CuecardUITests.xcodeproj" -scheme CuecardUITests \
    -destination "id=$udid" -derivedDataPath "$out/dd" DEVELOPMENT_TEAM="$team" \
    -allowProvisioningUpdates -allowProvisioningDeviceRegistration "$@" > "$out/test.log" 2>&1
}
set +e
run_tests "$@"
status=$?
# A phone that has been idle often misses the first automation handshake; a second try may work.
if [ $status -ne 0 ] && grep -q "Timed out while enabling automation mode" "$out/test.log"; then
  echo "e2e-ios: automation mode timed out (phone idle?); trying once more"
  run_tests "$@"
  status=$?
fi
set -e
grep -E "^Test Case .*(passed|failed)|error: |Testing failed|Executed [0-9]+ tests?|CUECARD-NOTE" "$out/test.log" | grep -v "^ " || true
if [ $status -eq 0 ]; then echo "e2e-ios: PASS"; else echo "e2e-ios: FAIL (full log: $out/test.log)"; fi
exit $status
