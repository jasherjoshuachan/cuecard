import XCTest

/// Record every scene, then export (like e2e/06-export.yaml). Each run adds two short clips and one joined
/// video to the phone's Photos library: delete them from Recents afterwards.
final class ExportTests: CuecardTestCase {
  func testExportToPhotos() {
    startFresh()
    keepTake()
    see("Scene 2 of 2, 1 of 2 recorded")
    keepTake()
    see("Go to scene 1, recorded")
    see("Go to scene 2, recorded")
    tap("Export to Photos")
    for label in ["Allow Full Access", "Allow"] where springboard.buttons[label].waitForExistence(timeout: 3) {
      springboard.buttons[label].tap()
      break
    }
    see("Saved to Photos", timeout: 90)
    see("2 clips and one joined video.")
    tap("OK")
  }
}
