import XCTest
final class Walk: XCTestCase {
  func testWalk() {
    let app = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari"); app.activate(); sleep(3)
    app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.7)).tap(); sleep(1)
    func flick(_ from: CGFloat, _ to: CGFloat) { let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: from)), z = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: to)); a.press(forDuration: 0.01, thenDragTo: z, withVelocity: XCUIGestureVelocity(2600), thenHoldForDuration: 0); usleep(2_100_000) }
    for _ in 0..<25 { flick(0.66, 0.24) }
    for _ in 0..<25 { flick(0.24, 0.66) }
  }
}
