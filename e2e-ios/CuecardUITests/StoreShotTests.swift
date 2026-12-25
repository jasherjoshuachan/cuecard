import XCTest

/// Takes the App Store screenshots (docs/store/): five screens of a real session on the back camera, kept in the
/// test results. Point the phone at a tidy, well-lit room or object first. Nothing is saved to Photos.
final class StoreShotTests: CuecardTestCase {
  let script = """
    Scene 1
    This is the room where I make every video.
    Scene 2
    The camera goes here, right at eye level.
    Scene 3
    Then I read one line, and record it.
    Scene 4
    That's the whole setup. Try it in your own room.
    """

  func shot(_ name: String) {
    Thread.sleep(forTimeInterval: 1)
    let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    shot.name = name
    shot.lifetime = .keepAlways
    add(shot)
  }

  /// Run this first: one picture of what the back camera sees, to check the view, the light and the status bar.
  func testSetup() {
    startFresh()
    tap("Use back camera")
    Thread.sleep(forTimeInterval: 2)
    shot("0-setup")
  }

  func testStoreShots() {
    // From the home screen, so the status bar has no "back to" link to the last app.
    XCUIDevice.shared.press(.home)
    Thread.sleep(forTimeInterval: 1)
    app.launch()
    let title = app.textFields.firstMatch
    XCTAssertTrue(title.waitForExistence(timeout: 15), "the script editor did not open")
    title.tap()
    title.typeText("My setup")
    if app.buttons["Continue"].waitForExistence(timeout: 1) { app.buttons["Continue"].tap() }
    let body = app.textViews.firstMatch
    body.tap()
    body.typeText(script)
    tap("Use script")
    see("Scene 1 of 4, 0 of 4 recorded", timeout: 10)

    // No person in the picture, so no face band; the guides get their own shot.
    tap("Use back camera")
    tap("Settings")
    let band = app.switches["Face band"]
    XCTAssertTrue(band.waitForExistence(timeout: 5))
    band.tap()
    app.buttons.matching(identifier: "Off").firstMatch.tap() // Safe zones; Countdown has an Off too
    tap("Done")
    Thread.sleep(forTimeInterval: 2) // exposure settles
    shot("1-ready")
    keepTake()

    see("Scene 2 of 4, 1 of 4 recorded")
    startTake()
    shot("2-recording")
    stopTake()
    tap("Save this take")

    see("Scene 3 of 4, 2 of 4 recorded")
    recordTake()
    shot("3-review")
    tap("Save this take")

    see("Scene 4 of 4, 3 of 4 recorded")
    tap("Settings")
    tap("All")
    tap("Done")
    shot("4-safe-zones")
    keepTake()

    tap("Export to Photos")
    see("Full video. All 4 scenes as one video")
    shot("5-export")
  }
}
