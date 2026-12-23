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

  /// Records about 2.5 s with the on-screen button and leaves the take under review.
  func recordTake() {
    tap("Start recording")
    guard button("Stop recording").waitForExistence(timeout: 8) else {
      return XCTFail("recording did not start. On screen:\n\(app.debugDescription)")
    }
    Thread.sleep(forTimeInterval: 2.5)
    tap("Stop recording")
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8))
  }

  func keepTake() {
    recordTake()
    tap("Save this take")
  }
}
