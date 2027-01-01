import Cocoa
// Real mouse and keys through macOS. One command per stdin line, answered with "ok": move|down|up|drag x y, key <code> [cmd]
var at = CGPoint.zero
func mouse(_ t: CGEventType, _ p: CGPoint) { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap) }
while let l = readLine() {
  let a = l.split(separator: " ").map(String.init)
  if a[0] == "key" {
    for d in [true, false] { let e = CGEvent(keyboardEventSource: nil, virtualKey: CGKeyCode(Int(a[1])!), keyDown: d)!; e.flags = a.count > 2 ? .maskCommand : []; e.post(tap: .cghidEventTap); usleep(20_000) }
  } else if a[0] == "dbl" {
    let p = CGPoint(x: Double(a[1])!, y: Double(a[2])!)
    let gap = a.count > 3 ? UInt32(a[3])! : 60 // ms from the first press to the second
    for n in 1...2 { for t in [CGEventType.leftMouseDown, .leftMouseUp] { let e = CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!; e.setIntegerValueField(.mouseEventClickState, value: Int64(n)); e.post(tap: .cghidEventTap); usleep(t == .leftMouseDown ? 30_000 : n == 1 ? (gap - 30) * 1000 : 1000) } }
    at = p
  } else {
    let p = CGPoint(x: Double(a[1])!, y: Double(a[2])!)
    switch a[0] {
    case "move": let s = at; for i in 1...8 { let k = Double(i) / 8; mouse(.mouseMoved, CGPoint(x: s.x + (p.x - s.x) * k, y: s.y + (p.y - s.y) * k)); usleep(8_000) }
    case "drag": let s = at; for i in 1...12 { let k = Double(i) / 12; mouse(.leftMouseDragged, CGPoint(x: s.x + (p.x - s.x) * k, y: s.y + (p.y - s.y) * k)); usleep(12_000) }
    case "down": mouse(.leftMouseDown, p)
    default: mouse(.leftMouseUp, p)
    }
    at = p
  }
  print("ok"); fflush(stdout)
}
