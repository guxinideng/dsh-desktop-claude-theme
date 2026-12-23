// The 聊天 / Agent switch drawn with the system's own Liquid Glass, laid over the
// web page. Press feel copied from the Bruno preview's `Liquid` modifier.
import AppKit
import SwiftUI

typealias Pick = @convention(c) (Int32) -> Void

final class State_: ObservableObject {
    @Published var selected: Int = 1
    @Published var hover: Int? = nil
    @Published var size = CGSize(width: 62, height: 28)
    var pick: Pick?
}

/// Room around the capsule for it to swell and throw its shadow.
let pad: CGFloat = 16

struct Bubble: Shape {
    func path(in r: CGRect) -> Path {
        let k = r.width / 16
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x * k, y: r.minY + y * k) }
        var s = Path()
        s.move(to: p(4.5, 2.2))
        s.addArc(tangent1End: p(13.5, 2.2), tangent2End: p(13.5, 4.2), radius: 2 * k)
        s.addArc(tangent1End: p(13.5, 11.2), tangent2End: p(11.5, 11.2), radius: 2 * k)
        s.addLine(to: p(7, 11.2)); s.addLine(to: p(4, 13.5)); s.addLine(to: p(4, 11.2))
        s.addArc(tangent1End: p(1.5, 11.2), tangent2End: p(1.5, 9.2), radius: 2 * k)
        s.addArc(tangent1End: p(1.5, 2.2), tangent2End: p(4.5, 2.2), radius: 2 * k)
        return s
    }
}

struct Prompt: Shape {
    func path(in r: CGRect) -> Path {
        let k = r.width / 16
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x * k, y: r.minY + y * k) }
        var s = Path()
        s.move(to: p(3.5, 5)); s.addLine(to: p(6.5, 8)); s.addLine(to: p(3.5, 11))
        s.move(to: p(8, 12.5)); s.addLine(to: p(12.5, 12.5))
        return s
    }
}

/// The shaders next to this module (lens.metal, from the Bruno preview).
let lens: ShaderLibrary = {
    var info = Dl_info()
    dladdr(#dsohandle, &info)
    let dir = URL(fileURLWithPath: String(cString: info.dli_fname)).deletingLastPathComponent()
    return ShaderLibrary(url: dir.appendingPathComponent("lens.metallib"))
}()

/// One frame, as LensStage in the Bruno preview: the bar, the icons outside the
/// lens and the icons inside it are refracted separately.
struct LensStage: View, Animatable {
    var x: CGFloat, k: CGFloat, stretch: CGFloat
    let selected: Int
    let width: CGFloat, height: CGFloat, bleed: CGFloat
    @Environment(\.colorScheme) private var scheme
    var animatableData: AnimatablePair<CGFloat, AnimatablePair<CGFloat, CGFloat>> {
        get { .init(x, .init(k, stretch)) }
        set { x = newValue.first; k = newValue.second.first; stretch = newValue.second.second }
    }
    private func icons(_ scale: CGFloat) -> some View {
        let n = height * 16 / 28 * scale
        return HStack(spacing: 0) {
            icon(Bubble(), 0, n).frame(width: width / 2, height: height)
            icon(Prompt(), 1, n).frame(width: width / 2, height: height)
        }.frame(width: width + bleed * 2, height: height + bleed * 2)
    }
    private func icon<S: Shape>(_ s: S, _ side: Int, _ n: CGFloat) -> some View {
        s.stroke(Color.primary.opacity(selected == side ? 0.92 : 0.6), style: StrokeStyle(lineWidth: n * 1.25 / 16, lineCap: .round, lineJoin: .round))
            .frame(width: n, height: n)
    }
    var body: some View {
        let dark = scheme == .dark, grow = 0.6 + 0.4 * k, q = height / 34
        let c = Shader.Argument.float2(x + bleed, height / 2 + bleed)
        let r = Shader.Argument.float2(25.5 * q * (1 + stretch) * grow, 22 * q * (1 - stretch * 0.5) * grow)
        let kk = Shader.Argument.float(min(max(k, 0), 1))
        let base = dark ? Shader.Argument.float3(0.24, 0.24, 0.26) : .float3(0.86, 0.85, 0.87)
        ZStack {
            Rectangle().fill(.white).frame(width: width + bleed * 2, height: height + bleed * 2)
                .colorEffect(lens.liquidBar(c, r, kk, .float2(width / 2 + bleed, height / 2 + bleed), .float2(width / 2, height / 2), .float(dark ? 1 : 0), base))
            // the chosen side
            Capsule().fill(Color.primary.opacity(0.085))
                .frame(width: width / 2 - 6, height: height - 6)
                .offset(x: (selected == 0 ? -1 : 1) * width / 4)
                .opacity(1 - Double(min(max(k, 0), 1)) * 0.6)
            icons(1).colorEffect(lens.outsideLens(c, r, kk))
            icons(1.16).layerEffect(lens.insideLens(c, r, kk, base), maxSampleOffset: CGSize(width: 16, height: 16))
        }
    }
}

/// The lens rises under the pointer and slides to the icon it is over; a click
/// only chooses. Motion taken from LensBar.
struct Switcher: View {
    @ObservedObject var state: State_
    @State private var x: CGFloat = 0
    @State private var k: CGFloat = 0
    @State private var stretch: CGFloat = 0
    @State private var at: Int?
    @State private var used: Int?

    var body: some View {
        let w = state.size.width, h = state.size.height
        let center: (Int) -> CGFloat = { (CGFloat($0) + 0.5) * w / 2 }
        HStack(spacing: 0) {
            ForEach(0..<2, id: \.self) { i in
                Color.clear.frame(width: w / 2, height: h).contentShape(Rectangle())
                    .onTapGesture { click(i) }
            }
        }
        .frame(width: w, height: h)
        .background {
            LensStage(x: x, k: k, stretch: stretch, selected: state.selected, width: w, height: h, bleed: pad)
                .allowsHitTesting(false)
        }
        .contentShape(Capsule())
        .onContinuousHover { phase in
            switch phase {
            case .active(let p): state.hover = p.x < w / 2 ? 0 : 1
            case .ended: state.hover = nil
            }
        }
        .onChange(of: state.hover) { _, side in
            guard let side else { used = nil; hide(); return }
            if used == side { return }
            used = nil
            let to = center(side)
            if at == nil {
                if k < 0.05 { x = to }
                withAnimation(.spring(duration: 0.34, bounce: 0.42)) { k = 1; x = to }
            } else if at != side {
                withAnimation(.spring(duration: 0.36, bounce: 0.28)) { x = to }
                squash(0.24)
            }
            at = side
        }
        .padding(pad)
    }
    private func squash(_ s: CGFloat) {
        withAnimation(.easeOut(duration: 0.1)) { stretch = s } completion: { withAnimation(.spring(duration: 0.42, bounce: 0.5)) { stretch = 0 } }
    }
    private func click(_ i: Int) {
        hide(); used = i
        if i != state.selected {
            withAnimation(.spring(duration: 0.3, bounce: 0.2)) { state.selected = i }
            state.pick?(Int32(i))
        }
    }
    private func hide() { at = nil; withAnimation(.spring(duration: 0.26, bounce: 0)) { k = 0 } }
}

final class Host: NSHostingView<Switcher> {
    override var mouseDownCanMoveWindow: Bool { false }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    // only the capsule takes clicks: the rest of the strip still drags the window
    override func hitTest(_ point: NSPoint) -> NSView? {
        let local = convert(point, from: superview)
        return bounds.insetBy(dx: pad, dy: pad).contains(local) ? super.hitTest(point) : nil
    }
}

@MainActor private enum Live {
    static let state = State_()
    static var host: Host?
    static weak var parent: NSView?
}

@_cdecl("ds_glass_attach")
func dsGlassAttach(_ view: UnsafeMutableRawPointer, _ pick: Pick) {
    let parent = Unmanaged<NSView>.fromOpaque(view).takeUnretainedValue()
    MainActor.assumeIsolated {
        Live.host?.removeFromSuperview()
        Live.state.pick = pick
        let host = Host(rootView: Switcher(state: Live.state))
        host.sizingOptions = []
        host.safeAreaRegions = []
        Live.host = host
        Live.parent = parent
        parent.addSubview(host)
    }
}

/// x, y, w, h: the switch in points from the top left of the window's content.
@_cdecl("ds_glass_place")
func dsGlassPlace(_ x: Double, _ y: Double, _ w: Double, _ h: Double, _ selected: Int32, _ dark: Int32, _ hidden: Int32) {
    MainActor.assumeIsolated {
        guard let host = Live.host, let parent = Live.parent else { return }
        if Live.state.size != CGSize(width: w, height: h) { Live.state.size = CGSize(width: w, height: h) }
        if Live.state.selected != Int(selected) { Live.state.selected = Int(selected) }
        let top = parent.isFlipped ? y - pad : parent.bounds.height - y - h - pad
        let frame = NSRect(x: x - pad, y: top, width: w + pad * 2, height: h + pad * 2)
        if host.frame != frame { host.frame = frame }
        host.autoresizingMask = parent.isFlipped ? [.maxXMargin, .maxYMargin] : [.maxXMargin, .minYMargin]
        let look = NSAppearance(named: dark != 0 ? .darkAqua : .aqua)
        if host.appearance?.name != look?.name { host.appearance = look }
        host.isHidden = hidden != 0
        // web views added or re-ordered later must not cover it
        if parent.subviews.last !== host { parent.addSubview(host, positioned: .above, relativeTo: nil) }
    }
}

/// For tests: a mouse press or release on one side, sent inside this process.
@_cdecl("ds_glass_poke")
func dsGlassPoke(_ side: Int32, _ down: Int32) {
    MainActor.assumeIsolated {
        guard let host = Live.host, let window = host.window else { return }
        if down == 2 { Live.state.hover = side < 0 ? nil : Int(side); return }
        let local = NSPoint(x: pad + Live.state.size.width * (side == 0 ? 0.25 : 0.75), y: host.bounds.midY)
        let at = host.convert(local, to: nil)
        if let e = NSEvent.mouseEvent(with: down != 0 ? .leftMouseDown : .leftMouseUp, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: down != 0 ? 1 : 0) {
            window.sendEvent(e)
        }
    }
}

/// macOS starts the file window's helper on first use, which holds the whole app
/// for a third of a second; making one panel ahead of time gets that over with.
@_cdecl("ds_warm_open_panel")
func dsWarmOpenPanel() {
    MainActor.assumeIsolated { _ = NSOpenPanel() }
}
