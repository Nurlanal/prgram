import UIKit
import CoreImage
import CoreImage.CIFilterBuiltins

struct LabelSpec: Equatable {
    var id: String
    var title: String
    var paperWidthMm: Double
    var printWidthMm: Double
    var heightMm: Double
    var isReceipt: Bool

    func widthDots(_ dpi: Int) -> Int { (Int((printWidthMm * Double(dpi) / 25.4).rounded()) / 8) * 8 }
    func heightDots(_ dpi: Int) -> Int { Int((heightMm * Double(dpi) / 25.4).rounded()) }

    static let presets: [LabelSpec] = [
        LabelSpec(id: "40x30", title: "40 × 30 mm", paperWidthMm: 40, printWidthMm: 40, heightMm: 30, isReceipt: false),
        LabelSpec(id: "50x30", title: "50 × 30 mm", paperWidthMm: 50, printWidthMm: 50, heightMm: 30, isReceipt: false),
        LabelSpec(id: "58x40", title: "58 × 40 mm", paperWidthMm: 58, printWidthMm: 58, heightMm: 40, isReceipt: false),
        LabelSpec(id: "58", title: "58 mm (çek kağızı)", paperWidthMm: 58, printWidthMm: 48, heightMm: 40, isReceipt: true),
        LabelSpec(id: "80", title: "80 mm (çek kağızı)", paperWidthMm: 80, printWidthMm: 72, heightMm: 50, isReceipt: true),
    ]

    static func from(_ s: AppSettings) -> LabelSpec {
        if s.labelSizeId == "custom" {
            let w = min(max(s.customWidthMm, 15), 120), h = min(max(s.customHeightMm, 10), 200)
            return LabelSpec(id: "custom", title: "Xüsusi \(Int(w)) × \(Int(h)) mm", paperWidthMm: w, printWidthMm: w, heightMm: h, isReceipt: false)
        }
        return presets.first { $0.id == s.labelSizeId } ?? presets[0]
    }
}

enum BarcodeEncoder {
    private static let L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"]
    private static let G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"]
    private static let R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"]
    private static let parity = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"]

    /// Barkodun modulları (true = qara xətt).
    static func modules(_ code: String, _ format: BarcodeUtils.LabelFormat) -> [Bool]? {
        switch format {
        case .ean13: return ean13(code)
        case .upcA: return ean13("0" + code)
        case .ean8: return ean8(code)
        case .code128: return code128(code)
        }
    }

    private static func bits(_ s: String) -> [Bool] { s.map { $0 == "1" } }

    static func ean13(_ code: String) -> [Bool]? {
        let d = code.compactMap { $0.wholeNumberValue }
        guard d.count == 13 else { return nil }
        var s = "101"
        let par = Array(parity[d[0]])
        for i in 1...6 { s += par[i - 1] == "L" ? L[d[i]] : G[d[i]] }
        s += "01010"
        for i in 7...12 { s += R[d[i]] }
        s += "101"
        return bits(s)
    }

    static func ean8(_ code: String) -> [Bool]? {
        let d = code.compactMap { $0.wholeNumberValue }
        guard d.count == 8 else { return nil }
        var s = "101"
        for i in 0...3 { s += L[d[i]] }
        s += "01010"
        for i in 4...7 { s += R[d[i]] }
        s += "101"
        return bits(s)
    }

    static func code128(_ code: String) -> [Bool]? {
        guard let data = code.data(using: .ascii) else { return nil }
        let f = CIFilter.code128BarcodeGenerator()
        f.message = data
        f.quietSpace = 0
        guard let out = f.outputImage else { return nil }
        let ctx = CIContext(options: [.useSoftwareRenderer: true])
        guard let cg = ctx.createCGImage(out, from: out.extent) else { return nil }
        let w = cg.width, h = cg.height
        guard w > 0, h > 0 else { return nil }
        var px = [UInt8](repeating: 255, count: w * h)
        let ok: Bool = px.withUnsafeMutableBytes { buf in
            guard let c = CGContext(data: buf.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w,
                                    space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return false }
            c.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
            return true
        }
        guard ok else { return nil }
        let row = (h / 2) * w
        return (0..<w).map { px[row + $0] < 128 }
    }
}

/// Qiymət etiketini printerin nöqtə ölçüsündə ağ-qara şəkil kimi çəkir.
enum LabelRenderer {
    static func render(_ p: Product, _ s: AppSettings, spec: LabelSpec? = nil) -> UIImage {
        let spec = spec ?? LabelSpec.from(s)
        let w = CGFloat(spec.widthDots(s.dpi)), h = CGFloat(spec.heightDots(s.dpi))
        let fmt = UIGraphicsImageRendererFormat()
        fmt.scale = 1
        fmt.opaque = true
        return UIGraphicsImageRenderer(size: CGSize(width: w, height: h), format: fmt).image { ctx in
            UIColor.white.setFill()
            ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
            draw(p, s, w: w, h: h, dpi: CGFloat(s.dpi), cg: ctx.cgContext)
        }
    }

    private static func font(_ size: CGFloat, _ weight: UIFont.Weight = .bold, mono: Bool = false) -> UIFont {
        mono ? UIFont.monospacedSystemFont(ofSize: size, weight: .regular) : UIFont.systemFont(ofSize: size, weight: weight)
    }

    private static func width(_ t: String, _ f: UIFont) -> CGFloat { (t as NSString).size(withAttributes: [.font: f]).width }

    private static func drawCentered(_ t: String, _ f: UIFont, cx: CGFloat, top: CGFloat, boxH: CGFloat) {
        let size = (t as NSString).size(withAttributes: [.font: f])
        (t as NSString).draw(at: CGPoint(x: cx - size.width / 2, y: top + (boxH - size.height) / 2),
                             withAttributes: [.font: f, .foregroundColor: UIColor.black])
    }

    private static func fit(_ t: String, maxW: CGFloat, maxH: CGFloat, weight: UIFont.Weight = .bold, mono: Bool = false) -> UIFont {
        var size = maxH
        while size > 5 {
            let f = font(size, weight, mono: mono)
            if width(t, f) <= maxW && f.lineHeight <= maxH * 1.05 { return f }
            size -= 0.5
        }
        return font(5, weight, mono: mono)
    }

    private static func wrap(_ words: [String], _ f: UIFont, _ maxW: CGFloat) -> [String] {
        var lines: [String] = []
        var cur = ""
        for w in words {
            let cand = cur.isEmpty ? w : cur + " " + w
            if width(cand, f) <= maxW || cur.isEmpty { cur = cand } else { lines.append(cur); cur = w }
        }
        if !cur.isEmpty { lines.append(cur) }
        return lines
    }

    private static func fitLines(_ text: String, maxW: CGFloat, boxH: CGFloat) -> ([String], UIFont) {
        let words = text.split(whereSeparator: { $0.isWhitespace }).map(String.init)
        var size = boxH * 0.8
        while size > 6 {
            let f = font(size)
            for n in 1...2 {
                if f.lineHeight > boxH / CGFloat(n) * 1.02 { continue }
                let lines = wrap(words, f, maxW)
                if lines.count <= n && lines.allSatisfy({ width($0, f) <= maxW }) { return (lines, f) }
            }
            size -= 1
        }
        let f = font(6)
        return (Array(wrap(words, f, maxW).prefix(2)), f)
    }

    private static func draw(_ p: Product, _ s: AppSettings, w: CGFloat, h: CGFloat, dpi: CGFloat, cg: CGContext) {
        let dpm = dpi / 25.4
        let margin = 1.5 * dpm
        let contentW = w - 2 * margin
        var y = margin
        let avail = h - 2 * margin
        let showStore = s.showStoreName && !s.storeName.trimmingCharacters(in: .whitespaces).isEmpty
        let bf = s.showBarcode ? BarcodeUtils.labelFormat(p.barcode, preference: s.labelBarcodeFormat) : nil
        var extras: [String] = []
        if s.showCode && !p.code.isEmpty { extras.append("Kod: \(p.code)") }
        if s.showDate { extras.append(Fmt.date(Fmt.nowMs())) }
        let extra = extras.joined(separator: "   ")

        var ws: [CGFloat] = [showStore ? 0.11 : 0, 0.25, 0.32, bf != nil ? 0.22 : 0, s.showBarcodeDigits ? 0.08 : 0, extra.isEmpty ? 0 : 0.08]
        let total = ws.reduce(0, +)
        ws = ws.map { $0 / total * avail }

        if showStore {
            let t = s.storeName.uppercased()
            drawCentered(t, fit(t, maxW: contentW, maxH: ws[0] * 0.85), cx: w / 2, top: y, boxH: ws[0])
            y += ws[0]
            cg.setFillColor(UIColor.black.cgColor)
            cg.fill(CGRect(x: margin, y: y - max(1, dpm * 0.25), width: contentW, height: max(1, dpm * 0.25)))
        }
        // Ad
        let (lines, nf) = fitLines(p.name, maxW: contentW, boxH: ws[1])
        let lh = ws[1] / CGFloat(max(lines.count, 1))
        for (i, l) in lines.enumerated() { drawCentered(l, nf, cx: w / 2, top: y + CGFloat(i) * lh, boxH: lh) }
        y += ws[1]
        // Qiymət
        let priceStr = Fmt.price(p.price), cur = " " + s.currency
        var size = ws[2] * 1.15
        var big = font(size, .heavy), small = font(size * 0.45)
        while size > 6 {
            big = font(size, .heavy); small = font(size * 0.45)
            if width(priceStr, big) + width(cur, small) <= contentW && big.capHeight <= ws[2] * 0.95 { break }
            size -= 1
        }
        let totalW = width(priceStr, big) + width(cur, small)
        let x0 = (w - totalW) / 2
        let baseline = y + (ws[2] + big.capHeight) / 2
        (priceStr as NSString).draw(at: CGPoint(x: x0, y: baseline - big.ascender), withAttributes: [.font: big, .foregroundColor: UIColor.black])
        (cur as NSString).draw(at: CGPoint(x: x0 + width(priceStr, big), y: baseline - small.ascender), withAttributes: [.font: small, .foregroundColor: UIColor.black])
        y += ws[2]
        // Barkod
        if let bf, let m = BarcodeEncoder.modules(p.barcode, bf) {
            let module = max(1, floor(contentW / CGFloat(m.count)))
            var scale: CGFloat = 1
            if CGFloat(m.count) * module > contentW { scale = contentW / (CGFloat(m.count) * module) }
            let bw = CGFloat(m.count) * module * scale
            let bx = margin + (contentW - bw) / 2
            cg.setFillColor(UIColor.black.cgColor)
            for (i, on) in m.enumerated() where on {
                cg.fill(CGRect(x: bx + CGFloat(i) * module * scale, y: y + ws[3] * 0.05, width: module * scale, height: ws[3] * 0.95))
            }
            y += ws[3]
        }
        if s.showBarcodeDigits {
            drawCentered(p.barcode, fit(p.barcode, maxW: contentW, maxH: ws[4] * 0.95, weight: .regular, mono: true), cx: w / 2, top: y, boxH: ws[4])
            y += ws[4]
        }
        if !extra.isEmpty {
            drawCentered(extra, fit(extra, maxW: contentW, maxH: ws[5] * 0.9, weight: .regular), cx: w / 2, top: y, boxH: ws[5])
        }
    }

    /// Şəkil → 1 bit/nöqtə (MSB solda). blackIsOne=false TSPL üçün.
    static func monochrome(_ img: UIImage, blackIsOne: Bool) -> (data: Data, width: Int, height: Int) {
        guard let cg = img.cgImage else { return (Data(), 0, 0) }
        let w = cg.width, h = cg.height
        var px = [UInt8](repeating: 255, count: w * h)
        px.withUnsafeMutableBytes { buf in
            if let c = CGContext(data: buf.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w,
                                 space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) {
                c.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
            }
        }
        let bpr = (w + 7) / 8
        var out = [UInt8](repeating: blackIsOne ? 0 : 0xFF, count: bpr * h)
        for y in 0..<h {
            for x in 0..<w where px[y * w + x] < 150 {
                let idx = y * bpr + x / 8
                let bit = UInt8(0x80 >> (x % 8))
                if blackIsOne { out[idx] |= bit } else { out[idx] &= ~bit }
            }
        }
        return (Data(out), w, h)
    }
}

// MARK: - Printer dilləri

protocol PrinterLanguage {
    func encode(_ img: UIImage, spec: LabelSpec, copies: Int, s: AppSettings) -> Data
}

/// ESC/POS — çek printerləri (Xprinter, Goojprt, Rongta, Epson TM və s.)
struct EscPos: PrinterLanguage {
    func encode(_ img: UIImage, spec: LabelSpec, copies: Int, s: AppSettings) -> Data {
        let m = LabelRenderer.monochrome(img, blackIsOne: true)
        let bpr = (m.width + 7) / 8
        var out = Data([0x1B, 0x40, 0x1B, 0x61, 0x01])
        for _ in 0..<min(max(copies, 1), 99) {
            var y = 0
            while y < m.height {
                let band = min(128, m.height - y)
                out.append(contentsOf: [0x1D, 0x76, 0x30, 0x00, UInt8(bpr & 0xFF), UInt8(bpr >> 8), UInt8(band & 0xFF), UInt8(band >> 8)])
                out.append(m.data.subdata(in: (y * bpr)..<((y + band) * bpr)))
                y += band
            }
            if spec.isReceipt {
                out.append(contentsOf: [0x1B, 0x64, 0x04])
                if s.cutPaper { out.append(contentsOf: [0x1D, 0x56, 0x42, 0x00]) }
            } else {
                out.append(contentsOf: [0x1B, 0x64, 0x01])
            }
        }
        return out
    }
}

/// TSPL — etiket printerləri (Xprinter XP-365B, TSC, Gprinter, HPRT)
struct Tspl: PrinterLanguage {
    func encode(_ img: UIImage, spec: LabelSpec, copies: Int, s: AppSettings) -> Data {
        let m = LabelRenderer.monochrome(img, blackIsOne: false)
        let bpr = (m.width + 7) / 8
        var out = Data()
        func cmd(_ t: String) { out.append(t.data(using: .ascii)!) }
        cmd(String(format: "SIZE %.1f mm,%.1f mm\r\n", locale: Locale(identifier: "en_US_POSIX"), spec.paperWidthMm, spec.heightMm))
        if spec.isReceipt { cmd("GAP 0 mm,0 mm\r\n") }
        else { cmd(String(format: "GAP %.1f mm,0 mm\r\n", locale: Locale(identifier: "en_US_POSIX"), s.gapMm)) }
        cmd("DIRECTION 1,0\r\nREFERENCE 0,0\r\nDENSITY \(min(max(s.darkness, 0), 15))\r\nSPEED 4\r\nCLS\r\n")
        let offset = max(0, (Int((spec.paperWidthMm * Double(s.dpi) / 25.4).rounded()) - m.width) / 2)
        cmd("BITMAP \(offset),0,\(bpr),\(m.height),0,")
        out.append(m.data)
        cmd("\r\nPRINT 1,\(min(max(copies, 1), 99))\r\n")
        return out
    }
}

// MARK: - PDF

enum LabelPdf {
    static func create(_ items: [(Product, Int)], _ s: AppSettings) throws -> URL {
        var hi = s
        hi.dpi = 300
        let spec = LabelSpec.from(hi)
        let pt = { (mm: Double) in CGFloat(mm * 72 / 25.4) }
        let page = CGRect(x: 0, y: 0, width: pt(spec.paperWidthMm), height: pt(spec.heightMm))
        let printW = pt(spec.printWidthMm)
        let data = UIGraphicsPDFRenderer(bounds: page).pdfData { ctx in
            for (p, copies) in items where copies > 0 {
                let img = LabelRenderer.render(p, hi, spec: spec)
                for _ in 0..<copies {
                    ctx.beginPage()
                    img.draw(in: CGRect(x: (page.width - printW) / 2, y: 0, width: printW, height: page.height))
                }
            }
        }
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("labels", isDirectory: true)
        try? FileManager.default.removeItem(at: dir)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appendingPathComponent("etiketler_\(Fmt.fileStamp()).pdf")
        try data.write(to: url)
        return url
    }
}
