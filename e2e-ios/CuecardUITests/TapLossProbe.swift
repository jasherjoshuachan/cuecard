#if !targetEnvironment(simulator) // the simulator has no volume buttons
import XCTest

/// Result on the iPhone XR, 25 Dec 2026: with Xcode filming the screen, 6 of 57 back-camera taps were lost before
/// the app heard them; without it, 0 of 60. So gen.rb turns the filming off.
///
/// Diagnosis, not a pass/fail check: how often the on-screen Start and Stop do nothing, and why. When a tap has
/// no effect, a volume button does the same job without touch. If that works, the app was fine and the touch was
/// lost; if it doesn't, the app itself is stuck. A start takes up to about 2.7 s, so a missed Start also reads the
/// flip-camera button: the app greys it out as soon as it hears the press. Run it alone and read the CUECARD-NOTE lines.
final class TapLossProbe: CuecardTestCase {
  private let retake = "Delete this take and record again"

  /// Taps `label`; true when `result` shows up within 3 s. Otherwise prints what the volume button did.
  private func press(_ label: String, expect result: String, _ name: String) -> Bool {
    tap(label)
    if button(result).waitForExistence(timeout: 3) { return true }
    // The step may land late on its own: then a press here would start or stop the wrong thing.
    guard button(label).exists else {
      print("CUECARD-NOTE: \(name): \(label) was slow, not lost")
      _ = button(result).waitForExistence(timeout: 8)
      return false
    }
    if label == "Start recording" {
      let flip = app.buttons.matching(NSPredicate(format: "label IN {'Use front camera', 'Use back camera'}")).firstMatch
      if flip.exists && !flip.isEnabled {
        let landed = button(result).waitForExistence(timeout: 8)
        print("CUECARD-NOTE: \(name): \(label) was heard but slow; \(landed ? "it started" : "it never started")")
        return false
      }
      print("CUECARD-NOTE: \(name): \(label) was never heard (flip button still on)")
    }
    let pressed = Date()
    XCUIDevice.shared.press(.volumeUp)
    let rescued = button(result).waitForExistence(timeout: 8)
    print("CUECARD-NOTE: \(name): \(label) did nothing; volume button \(rescued ? "worked (touch lost)" : "did nothing (app stuck)"), \(String(format: "%.1f", Date().timeIntervalSince(pressed))) s")
    return false
  }

  private func trial(_ name: String, takes: Int) {
    var starts = 0, stops = 0, retakes = 0
    for take in 1...takes {
      if !press("Start recording", expect: "Stop recording", "\(name) take \(take)") { starts += 1 }
      Thread.sleep(forTimeInterval: 1.5)
      if !press("Stop recording", expect: retake, "\(name) take \(take)") { stops += 1 }
      guard button(retake).waitForExistence(timeout: 15) else {
        return XCTFail("\(name) take \(take) never stopped. On screen:\n\(app.debugDescription)")
      }
      tap(retake)
      if !button("Start recording").waitForExistence(timeout: 4), button(retake).exists {
        retakes += 1
        print("CUECARD-NOTE: \(name) take \(take): Retake did nothing; tapping again")
        tap(retake)
      }
    }
    print("CUECARD-NOTE: \(name): start failed \(starts) of \(takes), stop failed \(stops) of \(takes), retake failed \(retakes) of \(takes)")
  }

  func testTapLoss() {
    XCUIDevice.shared.press(.home)
    startFresh()
    trial("front", takes: 4)
    tap("Use back camera")
    Thread.sleep(forTimeInterval: 2)
    trial("back", takes: 20)
  }
}
#endif
