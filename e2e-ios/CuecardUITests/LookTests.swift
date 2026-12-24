import XCTest

/// Brightness is kept after a restart; "Same look in every scene" locks at the first take, is still locked
/// after a restart on the same camera, and Unlock clears it. Runs on the back camera, which can lock focus.
final class LookTests: CuecardTestCase {
  func openSettings() {
    tap("Settings")
    see("Same look in every scene")
  }

  func closeSettings() {
    tap("Done")
    XCTAssertTrue(button("Start recording").waitForExistence(timeout: 5), "Settings did not close")
  }

  /// The switch row, scrolled into view if the sheet is too short to show it.
  func lookSwitch() -> XCUIElement {
    let s = app.switches["Same look in every scene"]
    XCTAssertTrue(s.waitForExistence(timeout: 5), "no Same look switch")
    if !s.isHittable { app.scrollViews.firstMatch.swipeUp() }
    return s
  }

  func testBrightnessAndSameLook() {
    startFresh()
    tap("Use back camera")
    Thread.sleep(forTimeInterval: 2)

    openSettings()
    tap("Brighter")
    tap("Brighter")
    see("Exposure +1.0")
    see("Locks brightness, colour and focus at the first take")
    let sw = lookSwitch()
    sw.tap()
    XCTAssertEqual(sw.value as? String, "1", "the switch did not turn on")
    see("Locks at the next take")
    closeSettings()

    startTake()
    tap("Stop recording")
    guard button("Save this take").waitForExistence(timeout: 10) else {
      return XCTFail("the take did not come up for review. On screen:\n\(app.debugDescription)")
    }
    tap("Save this take")
    see("Scene 2 of 2, 1 of 2 recorded")
    openSettings()
    see("Look locked from this script’s first take")
    see("Exposure +1.0")
    closeSettings()

    // A restart that keeps the test folder: brightness and the look must still be there.
    app.terminate()
    app.launchArguments = ["-cuecardUITest", "1", "-cuecardUITestKeep", "1"]
    app.launch()
    see("Scene 2 of 2, 1 of 2 recorded", timeout: 15)
    openSettings()
    see("Exposure +1.0")
    // The app opens on the front camera; the look belongs to the back one.
    see("Locks at the next take")
    closeSettings()
    tap("Use back camera")
    Thread.sleep(forTimeInterval: 2)
    openSettings()
    see("Look locked from this script’s first take")

    tap("Unlock")
    see("Locks at the next take")
    closeSettings()
  }
}
