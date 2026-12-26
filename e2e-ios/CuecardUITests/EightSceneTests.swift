import XCTest

/// The release check from BRIEF.md (like e2e/11-eight-scenes.yaml): the 8-scene sample script recorded,
/// scene 7 retaken, then the full video and the 8 separate clips saved. Also keeps screenshots of the "All"
/// and TikTok safe-zone lines in the test results. Adds 9 videos to the phone's Photos each run.
final class EightSceneTests: CuecardTestCase {
  /// docs/brief/data/sample-script.txt
  let script = """
    Scene 1
    I found the app behind a viral reel.
    Scene 2
    It shows one line of script right under the camera.
    Scene 3
    So I built my own. It's free and it's open source.
    Scene 4
    You paste a script, and it splits it into scenes.
    Scene 5
    Read the scene out loud first. Nothing is recording yet.
    Scene 6
    When you're ready, tap record. Tap again to stop.
    Scene 7
    Not happy with it? Retake just that scene. Everything else stays exactly where it was, so you never lose a good take while you fix a bad one, and you can keep going until every scene feels right before you export the full video to your camera roll and post it wherever you like.
    Scene 8
    Link's in my bio. Go make something.
    """

  func screenshot(_ name: String) {
    let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    shot.name = name
    shot.lifetime = .keepAlways
    add(shot)
  }

  func showGuide(_ label: String) {
    tap("Settings")
    if !button(label).waitForExistence(timeout: 3) { tap("Settings") }
    tap(label)
    tap("Done")
    XCTAssertTrue(button("Start recording").waitForExistence(timeout: 5), "Settings did not close")
    screenshot("Safe zone: \(label)")
  }

  func testEightScenes() {
    app.launch()
    let title = app.textFields.firstMatch
    XCTAssertTrue(title.waitForExistence(timeout: 15), "the script editor did not open")
    title.tap()
    title.typeText("Sample script")
    if app.buttons["Continue"].waitForExistence(timeout: 1) { app.buttons["Continue"].tap() }
    let body = app.textViews.firstMatch
    body.tap()
    body.typeText(script)
    XCTAssertTrue(
      app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH '8 scenes'")).firstMatch.waitForExistence(timeout: 8),
      "the editor did not count 8 scenes"
    )
    tap("Use script")
    see("Scene 1 of 8, 0 of 8 recorded", timeout: 10)

    showGuide("All")
    showGuide("TikTok")

    for n in 1...6 {
      keepTake()
      see("Scene \(n + 1) of 8, \(n) of 8 recorded")
    }
    // Scene 7, the longest card: the first take is thrown away, the second kept.
    recordTake()
    tap("Delete this take and record again")
    see("Scene 7 of 8, 6 of 8 recorded")
    keepTake()
    see("Scene 8 of 8, 7 of 8 recorded")
    keepTake()
    for n in 1...8 { see("Go to scene \(n), recorded") }

    tap("Export to Photos")
    tap("Full video. All 8 scenes as one video")
    for label in ["Allow Full Access", "Allow"] where springboard.buttons[label].waitForExistence(timeout: 3) {
      springboard.buttons[label].tap()
      break
    }
    see("Saved to Photos", timeout: 240)
    seeSaved("Full video. All 8 scenes as one video")
    tap("Done")
    tap("Export to Photos")
    tap("Separate clips. 8 clips, one per scene")
    see("Saved to Photos", timeout: 240)
    seeSaved("Separate clips. 8 clips, one per scene")
    tap("Done")
  }
}
