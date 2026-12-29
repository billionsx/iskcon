import CoreGraphics
import Foundation
// жест двумя пальцами на трекпаде с разгоном: flick x y точек
let a = CommandLine.arguments, x = Double(a[1])!, y = Double(a[2])!, total = Double(a[3])!
CGWarpMouseCursorPosition(CGPoint(x: x, y: y)); usleep(60000)
func ev(_ d: Double, _ phase: Int64, _ mom: Int64) { let e = CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 1, wheel1: Int32(d.rounded()), wheel2: 0, wheel3: 0)!; e.location = CGPoint(x: x, y: y); e.setIntegerValueField(.scrollWheelEventIsContinuous, value: 1); e.setIntegerValueField(CGEventField(rawValue: 99)!, value: phase); e.setIntegerValueField(CGEventField(rawValue: 123)!, value: mom); e.post(tap: .cghidEventTap); usleep(8000) }
print("доступ", CGPreflightPostEventAccess())
ev(0, 128, 0); ev(total * 0.03, 1, 0); for _ in 0..<8 { ev(total * 0.045, 2, 0) }; ev(0, 4, 0)
var v = total * 0.055; ev(v, 0, 1); for _ in 0..<70 { v *= 0.93; if abs(v) < 1 { break }; ev(v, 0, 2) }; ev(0, 0, 3)
