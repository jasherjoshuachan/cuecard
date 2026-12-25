#if !targetEnvironment(simulator) // the simulator has no volume buttons
import XCTest

/// Volume keys start and stop recording, only on the camera screen (like e2e/04-volume-keys.yaml).
/// The buttons can only be pressed on a real iPhone, not the simulator.
final class VolumeKeyTests: CuecardTestCase {
  func testVolumeKeysRecord() {
    startFresh()
    XCUIDevice.shared.press(.volumeUp)
    XCTAssertTrue(button("Stop recording").waitForExistence(timeout: 5), "Volume Up did not start recording")
    Thread.sleep(forTimeInterval: 2.5)
    XCUIDevice.shared.press(.volumeDown)
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8), "Volume Down did not stop recording")

    // While a take is under review the keys do nothing.
    XCUIDevice.shared.press(.volumeUp)
    XCTAssertFalse(button("Stop recording").waitForExistence(timeout: 2), "a key started recording during review")
    tap("Save this take")
    see("Scene 2 of 2, 1 of 2 recorded")

    // Nor with Settings open.
    tap("Settings")
    XCTAssertTrue(button("Done").waitForExistence(timeout: 5))
    XCUIDevice.shared.press(.volumeUp)
    XCTAssertFalse(button("Stop recording").waitForExistence(timeout: 2), "a key started recording behind Settings")
    tap("Done")

    // Back on the camera, either key starts and stops.
    XCTAssertTrue(button("Start recording").waitForExistence(timeout: 5))
    XCUIDevice.shared.press(.volumeUp)
    XCTAssertTrue(button("Stop recording").waitForExistence(timeout: 5))
    Thread.sleep(forTimeInterval: 2)
    XCUIDevice.shared.press(.volumeUp)
    XCTAssertTrue(button("Save this take").waitForExistence(timeout: 8))
    tap("Delete this take and record again")
  }
}
#endif
