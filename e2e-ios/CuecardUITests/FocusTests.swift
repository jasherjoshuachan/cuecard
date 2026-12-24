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
    let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    shot.lifetime = .keepAlways
    add(shot)
    // The app's own buttons still count as hittable underneath, so look for a Control Center tile (English phone).
    let tile = springboard.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "Airplane Mode")).firstMatch
    XCTAssertTrue(tile.exists, "Control Center did not open")
    // Swipe up from the bottom edge closes it.
    springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.999))
      .press(forDuration: 0.05, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)))
    Thread.sleep(forTimeInterval: 1.5)
    XCTAssertFalse(tile.exists, "Control Center did not close")
    XCTAssertFalse(button("Save this take").exists, "Control Center ended the take")
    tap("Stop recording")
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8))
    XCTAssertFalse(app.alerts.firstMatch.exists)
  }

  func testLeavingTheAppEndsTheTakeAndKeepsIt() {
    startFresh()
    startTake()
    XCUIDevice.shared.press(.home)
    // Longer than the take, so time away counted as take would show in its length.
    Thread.sleep(forTimeInterval: 20)
    app.activate()
    let alert = app.alerts.firstMatch
    if alert.waitForExistence(timeout: 4) { alert.buttons.firstMatch.tap() }
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8), "the take was lost")
    tap("Save this take")
    see("Scene 2 of 2, 1 of 2 recorded")
    tap("Previous scene")
    let length = app.descendants(matching: .any).matching(NSPredicate(format: "label MATCHES %@", ".*take [0-9] s")).firstMatch
    XCTAssertTrue(length.waitForExistence(timeout: 8), "the time away was counted as part of the take")
  }
}
