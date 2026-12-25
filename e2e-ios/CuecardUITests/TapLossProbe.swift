import XCTest

/// Diagnosis, not a pass/fail check: how often the on-screen Start and Stop do nothing, and why. When a tap has
/// no effect, a volume button does the same job without touch. If that works, the app was fine and the touch was
/// lost; if it doesn't, the app itself is stuck. Run it alone and read the CUECARD-NOTE lines.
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
    XCUIDevice.shared.press(.volumeUp)
    let rescued = button(result).waitForExistence(timeout: 8)
    print("CUECARD-NOTE: \(name): \(label) did nothing; volume button \(rescued ? "worked (touch lost)" : "did nothing (app stuck)")")
    return false
  }

  private func trial(_ name: String, takes: Int) {
    var starts = 0, stops = 0
    for take in 1...takes {
      if !press("Start recording", expect: "Stop recording", "\(name) take \(take)") { starts += 1 }
      Thread.sleep(forTimeInterval: 1.5)
      if !press("Stop recording", expect: retake, "\(name) take \(take)") { stops += 1 }
      guard button(retake).waitForExistence(timeout: 15) else {
        return XCTFail("\(name) take \(take) never stopped. On screen:\n\(app.debugDescription)")
      }
      tap(retake)
    }
    print("CUECARD-NOTE: \(name): start failed \(starts) of \(takes), stop failed \(stops) of \(takes)")
  }

  func testTapLoss() {
    XCUIDevice.shared.press(.home)
    startFresh()
    trial("front", takes: 4)
    tap("Use back camera")
    Thread.sleep(forTimeInterval: 2)
    trial("back", takes: 10)
  }
}
