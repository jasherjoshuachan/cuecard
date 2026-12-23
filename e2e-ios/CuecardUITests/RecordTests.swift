import XCTest

/// Record, retake, keep; the screen-reader header and dots during a retake (like e2e/02-record.yaml).
final class RecordTests: CuecardTestCase {
  func testRecordRetakeKeep() {
    startFresh()
    recordTake()
    tap("Delete this take and record again")
    XCTAssertTrue(button("Start recording").waitForExistence(timeout: 5))
    see("Scene 1 of 2, 0 of 2 recorded")

    keepTake()
    see("Scene 2 of 2, 1 of 2 recorded")
    see("Go to scene 1, recorded")

    // Reviewing a retake of a kept scene: its kept clip still counts.
    tap("Previous scene")
    see("Scene 1 of 2, 1 of 2 recorded")
    recordTake()
    see("Scene 1 of 2, 1 of 2 recorded")
    see("Go to scene 1, recorded")
    tap("Delete this take and record again")
    see("Scene 1 of 2, 1 of 2 recorded")
  }
}
