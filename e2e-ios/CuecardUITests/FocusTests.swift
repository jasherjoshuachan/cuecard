import XCTest

/// Control Center must not end a take (the app is still on screen); leaving the app does, and keeps it.
final class FocusTests: CuecardTestCase {
  func testControlCenterDoesNotEndATake() {
    startFresh()
    startTake()
    // Swipe down from the top right corner, where Face ID iPhones keep Control Center.
    let corner = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.0))
    corner.press(forDuration: 0.05, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.6)))
    XCTAssertTrue(app.wait(for: .runningForeground, timeout: 5))
    Thread.sleep(forTimeInterval: 2)
    add(XCTAttachment(screenshot: XCUIScreen.main.screenshot()))
    // Swipe up from the bottom edge closes it.
    springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.999))
      .press(forDuration: 0.05, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)))
    Thread.sleep(forTimeInterval: 1.5)
    XCTAssertFalse(button("Save this take").exists, "Control Center ended the take")
    tap("Stop recording")
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8))
    XCTAssertFalse(app.alerts.firstMatch.exists)
  }

  func testLeavingTheAppEndsTheTakeAndKeepsIt() {
    startFresh()
    startTake()
    XCUIDevice.shared.press(.home)
    Thread.sleep(forTimeInterval: 3)
    app.activate()
    let alert = app.alerts.firstMatch
    if alert.waitForExistence(timeout: 4) { alert.buttons.firstMatch.tap() }
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8), "the take was lost")
    tap("Save this take")
    see("Scene 2 of 2, 1 of 2 recorded")
  }
}
