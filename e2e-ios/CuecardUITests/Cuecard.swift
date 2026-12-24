import XCTest

/// Shared steps for the iPhone tests. Every test launches with `-cuecardUITest 1`, so the app uses its own
/// data folder, emptied at launch (src/testMode.ts): real takes on the phone are never read or changed.
class CuecardTestCase: XCTestCase {
  let app = XCUIApplication(bundleIdentifier: "io.github.jasherjoshuachan.cuecard")
  let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")

  override func setUp() {
    continueAfterFailure = false
    app.launchArguments = ["-cuecardUITest", "1"]
  }

  override func tearDown() {
    app.terminate()
  }

  func element(_ label: String) -> XCUIElement {
    app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
  }

  func button(_ label: String) -> XCUIElement { app.buttons[label] }

  func see(_ label: String, timeout: TimeInterval = 8, file: StaticString = #filePath, line: UInt = #line) {
    XCTAssertTrue(element(label).waitForExistence(timeout: timeout), "not visible: \(label)", file: file, line: line)
  }

  func tap(_ label: String, file: StaticString = #filePath, line: UInt = #line) {
    let b = button(label)
    XCTAssertTrue(b.waitForExistence(timeout: 8), "no button: \(label)", file: file, line: line)
    b.tap()
  }

  /// A fresh app with a two-scene script, on scene 1 (like e2e/helpers/fresh.yaml).
  func startFresh() {
    app.launch()
    let title = app.textFields.firstMatch
    XCTAssertTrue(title.waitForExistence(timeout: 15), "the script editor did not open")
    title.tap()
    title.typeText("Launch video")
    // iOS shows a one-time keyboard tip on some phones.
    if app.buttons["Continue"].waitForExistence(timeout: 1) { app.buttons["Continue"].tap() }
    let body = app.textViews.firstMatch
    body.tap()
    body.typeText("Hi I am Jasher and this is the first scene of my launch video\n\nShort second scene")
    see("2 scenes · ~8 s")
    tap("Use script")
    see("Scene 1 of 2, 0 of 2 recorded", timeout: 10)
  }

  /// Taps Start recording and waits about 2.5 s into the take.
  func startTake() {
    tap("Start recording")
    var started = button("Stop recording").waitForExistence(timeout: 4)
    if !started {
      // Seen on the XR right after the script editor closed: the device log showed the tap reach the
      // app's window with the button enabled and the camera running, yet the press handler never ran
      // (no haptic, no record request). Tap once more and say so in the log: if the second tap works
      // the first touch was lost, if not the app itself is stuck. A start that was only slow passes
      // too (the app ignores a press while a start is in flight); a haptic right after the first tap
      // in the device log tells it apart. It may also land right now, leaving nothing to tap.
      let start = button("Start recording")
      if start.exists {
        print("CUECARD-NOTE: no recording 4 s after the first Start recording tap; tapping again")
        start.tap()
      }
      started = button("Stop recording").waitForExistence(timeout: 8)
    }
    guard started else {
      return XCTFail("recording did not start. On screen:\n\(app.debugDescription)")
    }
    Thread.sleep(forTimeInterval: 2.5)
  }

  /// Records about 2.5 s with the on-screen button and leaves the take under review.
  func recordTake() {
    startTake()
    tap("Stop recording")
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8))
  }

  func keepTake() {
    recordTake()
    tap("Save this take")
  }
}
