import SwiftUI
import AVFoundation
import AudioToolbox

/// Eyni barkodun ardıcıl təkrar oxunmasının qarşısını alır.
enum ScanGuard {
    private static var lastCode: String?
    private static var lastSeen = Date.distantPast

    static func accept(_ code: String) -> Bool {
        let now = Date()
        if code == lastCode && now.timeIntervalSince(lastSeen) < 1.5 { lastSeen = now; return false }
        lastCode = code
        lastSeen = now
        return true
    }

    static func scannerOpened() { lastSeen = Date() }
}

enum ScanFeedback {
    static func play(beep: Bool, vibrate: Bool) {
        if beep { AudioServicesPlaySystemSound(1057) }
        if vibrate { UINotificationFeedbackGenerator().notificationOccurred(.success) }
    }
}

final class CameraController: NSObject, ObservableObject, AVCaptureMetadataOutputObjectsDelegate {
    let session = AVCaptureSession()
    @Published var authorized: Bool?
    @Published var torchOn = false
    var onCode: ((String) -> Void)?
    private var configured = false

    func start() {
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            authorized = true
            configureAndRun()
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .video) { ok in
                DispatchQueue.main.async {
                    self.authorized = ok
                    if ok { self.configureAndRun() }
                }
            }
        default:
            authorized = false
        }
    }

    private func configureAndRun() {
        if !configured {
            configured = true
            session.beginConfiguration()
            session.sessionPreset = .high
            if let dev = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
               let input = try? AVCaptureDeviceInput(device: dev), session.canAddInput(input) {
                session.addInput(input)
                if dev.isFocusModeSupported(.continuousAutoFocus) {
                    try? dev.lockForConfiguration()
                    dev.focusMode = .continuousAutoFocus
                    if dev.isAutoFocusRangeRestrictionSupported { dev.autoFocusRangeRestriction = .near }
                    dev.unlockForConfiguration()
                }
            }
            let out = AVCaptureMetadataOutput()
            if session.canAddOutput(out) {
                session.addOutput(out)
                out.setMetadataObjectsDelegate(self, queue: .main)
                let wanted: [AVMetadataObject.ObjectType] = [.ean13, .ean8, .upce, .code128, .code39, .itf14, .interleaved2of5, .qr]
                out.metadataObjectTypes = wanted.filter { out.availableMetadataObjectTypes.contains($0) }
            }
            session.commitConfiguration()
        }
        let s = session
        DispatchQueue.global(qos: .userInitiated).async { if !s.isRunning { s.startRunning() } }
    }

    func stop() {
        setTorch(false)
        let s = session
        DispatchQueue.global(qos: .userInitiated).async { if s.isRunning { s.stopRunning() } }
    }

    func setTorch(_ on: Bool) {
        guard let dev = AVCaptureDevice.default(for: .video), dev.hasTorch else { return }
        try? dev.lockForConfiguration()
        dev.torchMode = on ? .on : .off
        dev.unlockForConfiguration()
        torchOn = on
    }

    func metadataOutput(_ output: AVCaptureMetadataOutput, didOutput metadataObjects: [AVMetadataObject], from connection: AVCaptureConnection) {
        guard let o = metadataObjects.compactMap({ $0 as? AVMetadataMachineReadableCodeObject }).first,
              let v = o.stringValue?.trimmingCharacters(in: .whitespacesAndNewlines), !v.isEmpty else { return }
        onCode?(v)
    }
}

final class PreviewUIView: UIView {
    override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
    var previewLayer: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
}

struct CameraPreview: UIViewRepresentable {
    let session: AVCaptureSession
    func makeUIView(context: Context) -> PreviewUIView {
        let v = PreviewUIView()
        v.previewLayer.session = session
        v.previewLayer.videoGravity = .resizeAspectFill
        v.backgroundColor = .black
        return v
    }
    func updateUIView(_ uiView: PreviewUIView, context: Context) {}
}

enum ScanMode { case normal, queue, pick }

/// Kamera ilə barkod skaneri. [onResult] — normal rejimdə nəticə ekranına keçmək, pick rejimində kodu qaytarmaq üçün.
struct ScannerView: View {
    let mode: ScanMode
    var onResult: (String) -> Void
    var onAddNew: (String) -> Void = { _ in }
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @Environment(\.dismiss) private var dismiss
    @StateObject private var cam = CameraController()
    @State private var handled = false
    @State private var last: (code: String, product: Product?, copies: Int)?
    @State private var manual = false
    @State private var manualText = ""
    @State private var lineUp = false

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if cam.authorized == true {
                CameraPreview(session: cam.session).ignoresSafeArea()
                overlay
            } else if cam.authorized == false {
                VStack(spacing: 14) {
                    Image(systemName: "camera.fill").font(.system(size: 56)).foregroundColor(.white)
                    Text("Kamera icazəsi lazımdır").font(.title3.bold()).foregroundColor(.white)
                    Text("Kamera yalnız barkod skan etmək üçün istifadə olunur.").foregroundColor(.white.opacity(0.8)).multilineTextAlignment(.center)
                    Button("Parametrləri aç") {
                        if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
                    }.buttonStyle(.borderedProminent)
                }.padding(32)
            }
            VStack {
                HStack {
                    CircleButton(icon: "chevron.left") { dismiss() }
                    Spacer()
                    if mode == .queue {
                        Button { dismiss() } label: {
                            Text("Siyahı: \(store.queueLabelCount) etiket").font(.subheadline.bold()).foregroundColor(.white)
                                .padding(.horizontal, 14).padding(.vertical, 10).background(Theme.green, in: Capsule())
                        }
                    }
                    Button { cam.setTorch(!cam.torchOn) } label: {
                        Label(cam.torchOn ? "Fənər açıq" : "Fənər bağlı", systemImage: cam.torchOn ? "flashlight.on.fill" : "flashlight.off.fill")
                            .font(.subheadline).foregroundColor(.white)
                            .padding(.horizontal, 14).padding(.vertical, 10).background(.black.opacity(0.45), in: Capsule())
                    }
                }.padding(.horizontal, 16).padding(.top, 8)
                Spacer()
                VStack(spacing: 14) {
                    if let l = last { lastCard(l) }
                    Text(mode == .pick ? "Məhsulun barkodunu çərçivəyə yönəldin"
                         : mode == .queue ? "Məhsulları bir-bir skan edin — çap siyahısına əlavə olunur"
                         : "Barkodu çərçivənin içinə yönəldin")
                        .font(.subheadline.weight(.semibold)).foregroundColor(.white).multilineTextAlignment(.center)
                    Button { manual = true } label: {
                        Label("Barkodu əl ilə daxil et", systemImage: "keyboard").font(.headline)
                            .frame(maxWidth: .infinity).frame(height: 54)
                            .background(Color.white, in: RoundedRectangle(cornerRadius: 18)).foregroundColor(.black)
                    }
                }.padding(20)
            }
        }
        .navigationBarHidden(true)
        .onAppear {
            ScanGuard.scannerOpened()
            handled = false
            cam.onCode = { code in if !handled && ScanGuard.accept(code) { handle(code) } }
            cam.start()
        }
        .onDisappear { cam.stop() }
        .alert("Barkodu daxil edin", isPresented: $manual) {
            TextField("Barkod", text: $manualText).keyboardType(.numberPad)
            Button("Axtar") { let t = manualText.trimmingCharacters(in: .whitespaces); manualText = ""; if !t.isEmpty { handle(t) } }
            Button("Ləğv et", role: .cancel) {}
        }
    }

    private var overlay: some View {
        GeometryReader { g in
            let fw = g.size.width * 0.8
            let fh = min(g.size.width * 0.55, g.size.height * 0.4)
            let rect = CGRect(x: (g.size.width - fw) / 2, y: g.size.height * 0.42 - fh / 2, width: fw, height: fh)
            ZStack {
                Path { p in
                    p.addRect(CGRect(origin: .zero, size: g.size))
                    p.addRoundedRect(in: rect, cornerSize: CGSize(width: 22, height: 22))
                }.fill(Color.black.opacity(0.5), style: FillStyle(eoFill: true))
                Corners().stroke(Color.white, style: StrokeStyle(lineWidth: 5, lineCap: .round))
                    .frame(width: rect.width, height: rect.height).position(x: rect.midX, y: rect.midY)
                Rectangle().fill(Theme.mint).frame(width: rect.width - 24, height: 3)
                    .position(x: rect.midX, y: lineUp ? rect.minY + 12 : rect.maxY - 12)
                    .animation(.linear(duration: 1.6).repeatForever(autoreverses: true), value: lineUp)
            }
            .onAppear { lineUp.toggle() }
        }.ignoresSafeArea()
    }

    private func lastCard(_ l: (code: String, product: Product?, copies: Int)) -> some View {
        HStack(spacing: 12) {
            Image(systemName: l.product != nil ? "checkmark.circle.fill" : "magnifyingglass")
                .font(.title2).foregroundColor(l.product != nil ? Theme.green : .red)
                .frame(width: 48, height: 48)
                .background((l.product != nil ? Theme.green : Color.red).opacity(0.15), in: RoundedRectangle(cornerRadius: 14))
            VStack(alignment: .leading, spacing: 2) {
                Text(l.product?.name ?? "Məhsul tapılmadı").bold().lineLimit(1)
                Text(l.code).font(.caption).foregroundColor(.secondary)
                if l.product != nil { Text("Siyahıya əlavə edildi • \(l.copies) etiket").font(.caption).foregroundColor(Theme.green) }
            }
            Spacer()
            if let p = l.product {
                Text(Fmt.priceWithCurrency(p.price, settings.s.currency)).font(.headline.weight(.heavy)).foregroundColor(Theme.green)
            } else {
                Button("Əlavə et") { onAddNew(l.code) }
            }
        }
        .padding(14)
        .background(Color(.systemBackground), in: RoundedRectangle(cornerRadius: 20))
    }

    private func handle(_ code: String) {
        if handled { return }
        handled = true
        ScanFeedback.play(beep: settings.s.beep, vibrate: settings.s.vibrate)
        if mode == .pick { onResult(code); return }
        let p = store.lookup(code)
        store.recordScan(code, p)
        var copies = 0
        if let p, mode == .queue || settings.s.autoAddToQueue { copies = store.addToQueue(p.barcode) }
        if mode == .queue {
            last = (code, p, copies)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) { handled = false }
        } else {
            onResult(code)
        }
    }
}

private struct Corners: Shape {
    func path(in r: CGRect) -> Path {
        let len = r.width * 0.12
        var p = Path()
        for (x, y, dx, dy) in [(r.minX, r.minY, 1.0, 1.0), (r.maxX, r.minY, -1.0, 1.0), (r.minX, r.maxY, 1.0, -1.0), (r.maxX, r.maxY, -1.0, -1.0)] {
            p.move(to: CGPoint(x: x + dx * len, y: y))
            p.addLine(to: CGPoint(x: x, y: y))
            p.addLine(to: CGPoint(x: x, y: y + dy * len))
        }
        return p
    }
}
