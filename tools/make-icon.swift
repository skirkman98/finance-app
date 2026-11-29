// Builds the Mac app icon: the piggy on a pastel squircle tile, same look as the Retirement Cash Flow icon.
// Usage: swift tools/make-icon.swift app/icon.png app/icon.icns
import AppKit
let args = CommandLine.arguments
let src = NSImage(contentsOfFile: args[1])!
let S: CGFloat = 1024
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(S), pixelsHigh: Int(S), bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
let tile = NSRect(x: 100, y: 100, width: 824, height: 824)
let path = NSBezierPath(roundedRect: tile, xRadius: 185, yRadius: 185)
NSGraphicsContext.current!.saveGraphicsState()
let sh = NSShadow(); sh.shadowColor = NSColor.black.withAlphaComponent(0.28); sh.shadowOffset = NSSize(width: 0, height: -12); sh.shadowBlurRadius = 24; sh.set()
NSColor.white.setFill(); path.fill()
NSGraphicsContext.current!.restoreGraphicsState()
NSGradient(starting: NSColor(red: 0.87, green: 0.96, blue: 0.92, alpha: 1), ending: NSColor(red: 0.62, green: 0.84, blue: 0.77, alpha: 1))!.draw(in: path, angle: -90)
let w: CGFloat = 540
src.draw(in: NSRect(x: (S - w) / 2, y: (S - w) / 2 - 6, width: w, height: w), from: .zero, operation: .sourceOver, fraction: 1)
NSGraphicsContext.restoreGraphicsState()
let png = rep.representation(using: .png, properties: [:])!
let big = args[2].replacingOccurrences(of: ".icns", with: "-1024.png")
try! png.write(to: URL(fileURLWithPath: big))
let set = args[2].replacingOccurrences(of: ".icns", with: ".iconset")
try? FileManager.default.removeItem(atPath: set)
try! FileManager.default.createDirectory(atPath: set, withIntermediateDirectories: true)
for (n, px) in [("16",16),("16@2x",32),("32",32),("32@2x",64),("128",128),("128@2x",256),("256",256),("256@2x",512),("512",512),("512@2x",1024)] {
  let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/sips")
  p.arguments = ["-z", "\(px)", "\(px)", big, "--out", "\(set)/icon_\(n.replacingOccurrences(of: "@2x", with: ""))x\(n.replacingOccurrences(of: "@2x", with: ""))\(n.contains("@2x") ? "@2x" : "").png"]
  p.standardOutput = FileHandle.nullDevice; try! p.run(); p.waitUntilExit()
}
let q = Process(); q.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil"); q.arguments = ["-c", "icns", set, "-o", args[2]]; try! q.run(); q.waitUntilExit()
try? FileManager.default.removeItem(atPath: set)
print("wrote", args[2])
