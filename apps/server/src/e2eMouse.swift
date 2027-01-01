import Cocoa
// Real mouse and keys through macOS. One command per stdin line, answered with "ok": move|down|up|drag x y, key <code> [cmd]
var at = CGPoint.zero
let awake = ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .latencyCritical], reason: "exact clicks")
func mouse(_ t: CGEventType, _ p: CGPoint) { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap) }
while let l = readLine() {
  let a = l.split(separator: " ").map(String.init)
  if a[0] == "key" {
    for d in [true, false] { let e = CGEvent(keyboardEventSource: nil, virtualKey: CGKeyCode(Int(a[1])!), keyDown: d)!; e.flags = a.count > 2 ? .maskCommand : []; e.post(tap: .cghidEventTap); usleep(20_000) }
  } else if a[0] == "dbl" {
    let p = CGPoint(x: Double(a[1])!, y: Double(a[2])!)
    let gap = a.count > 3 ? Double(a[3])! : 60 // ms from the first press to the second, kept exactly
    let plan: [(CGEventType, Int64, Double)] = [(.leftMouseDown, 1, 0), (.leftMouseUp, 1, 40), (.leftMouseDown, 2, gap), (.leftMouseUp, 2, gap + 40)]
    let evs = plan.map { (t, n, _) -> CGEvent in let e = CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!; e.setIntegerValueField(.mouseEventClickState, value: n); return e }
    let t0 = DispatchTime.now().uptimeNanoseconds
    for (k, e) in evs.enumerated() { let due = t0 + UInt64(plan[k].2 * 1_000_000); while DispatchTime.now().uptimeNanoseconds < due {}; e.timestamp = DispatchTime.now().uptimeNanoseconds; e.post(tap: .cghidEventTap) }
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
