import XCTest

/// Brightness is kept after a restart; "Same look in every scene" locks at the first take, Unlock clears it,
/// Brighter changes a locked look, and the look is still locked after a restart on the same camera. Runs on
/// the back camera, which can lock focus.
final class LookTests: CuecardTestCase {
  /// Opens Settings. Right after a take is kept the button can still be off for a moment (the app is moving
  /// to the next scene), so tap again if the sheet has not opened.
  func openSettings() {
    tap("Settings")
    if !element("Same look in every scene").waitForExistence(timeout: 3) {
      print("CUECARD-NOTE: Settings did not open 3 s after the tap; tapping again")
      tap("Settings")
    }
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
    useBackCamera()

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

    takeAndKeep()
    see("Scene 2 of 2, 1 of 2 recorded")
    openSettings()
    see("Look locked from this script’s first take")
    see("Exposure +1.0")

    // Unlock: the next take locks again.
    tap("Unlock")
    see("Locks at the next take")
    closeSettings()
    takeAndKeep()
    openSettings()
    see("Look locked from this script’s first take")

    // Brighter while locked changes the locked look (a locked camera ignores exposure bias).
    tap("Brighter")
    tap("Brighter")
    see("Exposure +2.0")
    see("Look locked from this script’s first take")
    closeSettings()

    // A restart that keeps the test folder: brightness and the look must still be there.
    app.terminate()
    app.launchArguments = ["-cuecardUITest", "1", "-cuecardUITestKeep", "1"]
    app.launch()
    see("Start recording", timeout: 15)
    openSettings()
    see("Exposure +2.0")
    // The app opens on the front camera; the look belongs to the back one.
    see("Locks at the next take")
    closeSettings()
    useBackCamera()
    openSettings()
    see("Look locked from this script’s first take")
    closeSettings()

    // A take with the brightened look still records and comes up for review.
    startTake()
    tap("Stop recording")
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 10), "the take did not come up for review")
    tap("Delete this take and record again")
  }

  /// Switches to the back camera and checks it did: right after the script editor closes the XR can drop
  /// the first tap (see startTake), so tap once more if the button still offers the back camera.
  func useBackCamera() {
    tap("Use back camera")
    if !button("Use front camera").waitForExistence(timeout: 3) {
      print("CUECARD-NOTE: still on the front camera 3 s after the tap; tapping again")
      tap("Use back camera")
    }
    XCTAssertTrue(button("Use front camera").waitForExistence(timeout: 5), "did not switch to the back camera")
    Thread.sleep(forTimeInterval: 2)
  }

  /// Records about 2.5 s and keeps it, printing the screen if the take does not come up for review.
  func takeAndKeep() {
    startTake()
    tap("Stop recording")
    guard button("Save this take").waitForExistence(timeout: 10) else {
      return XCTFail("the take did not come up for review. On screen:\n\(app.debugDescription)")
    }
    tap("Save this take")
    // Wait until the take is stored and the camera screen is back before the next step.
    XCTAssertTrue(button("Start recording").waitForExistence(timeout: 8), "the camera screen did not come back")
    see("Go to scene 1, recorded")
  }
}
