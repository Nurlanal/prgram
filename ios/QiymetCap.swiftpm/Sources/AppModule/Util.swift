import Foundation

enum TextNorm {
    /// Kiçik hərf + Azərbaycan hərflərinin latın qarşılığı (axtarış və sütun tanıma üçün).
    static func fold(_ s: String) -> String {
        var out = ""
        out.reserveCapacity(s.count)
        for ch in s.lowercased() {
            switch ch {
            case "ə": out.append("e")
            case "ı": out.append("i")
            case "ş": out.append("s")
            case "ç": out.append("c")
            case "ğ": out.append("g")
            case "ö": out.append("o")
            case "ü": out.append("u")
            case "i̇": out.append("i")
            default: out.append(ch)
            }
        }
        return out.replacingOccurrences(of: "\u{0307}", with: "")
    }
}

enum Fmt {
    static func price(_ v: Double) -> String {
        String(format: "%.2f", locale: Locale(identifier: "en_US_POSIX"), (v * 100).rounded() / 100)
    }

    static func priceWithCurrency(_ v: Double, _ currency: String) -> String { "\(price(v)) \(currency)" }

    private static func formatter(_ f: String) -> DateFormatter {
        let d = DateFormatter()
        d.locale = Locale(identifier: "az_AZ")
        d.dateFormat = f
        return d
    }
    private static let dt = formatter("dd.MM.yyyy HH:mm")
    private static let d = formatter("dd.MM.yyyy")
    private static let t = formatter("HH:mm")
    private static let stamp = formatter("yyyyMMdd_HHmm")

    static func dateTime(_ ms: Int64) -> String { dt.string(from: Date(timeIntervalSince1970: Double(ms) / 1000)) }
    static func date(_ ms: Int64) -> String { d.string(from: Date(timeIntervalSince1970: Double(ms) / 1000)) }
    static func time(_ ms: Int64) -> String { t.string(from: Date(timeIntervalSince1970: Double(ms) / 1000)) }
    static func fileStamp() -> String { stamp.string(from: Date()) }

    static func nowMs() -> Int64 { Int64(Date().timeIntervalSince1970 * 1000) }

    /// "2,50", "2.50 AZN", "1 234,50", "₼3" → Double (2 rəqəm dəqiqliklə).
    static func parsePrice(_ input: String) -> Double? {
        var s = String(input.trimmingCharacters(in: .whitespacesAndNewlines).filter { $0.isASCII && ($0.isNumber || $0 == "." || $0 == "," || $0 == "-") })
        if s.isEmpty || s == "-" { return nil }
        let lastDot = s.lastIndex(of: ".")
        let lastComma = s.lastIndex(of: ",")
        if let ld = lastDot, let lc = lastComma {
            if lc > ld { s = s.replacingOccurrences(of: ".", with: "").replacingOccurrences(of: ",", with: ".") }
            else { s = s.replacingOccurrences(of: ",", with: "") }
        } else if lastComma != nil {
            if s.filter({ $0 == "," }).count > 1 { s = s.replacingOccurrences(of: ",", with: "") }
            else { s = s.replacingOccurrences(of: ",", with: ".") }
        } else if s.filter({ $0 == "." }).count > 1 {
            s = s.replacingOccurrences(of: ".", with: "")
        }
        guard let v = Decimal(string: s, locale: Locale(identifier: "en_US_POSIX")) else { return nil }
        var value = v
        var rounded = Decimal()
        NSDecimalRound(&rounded, &value, 2, .plain)
        return NSDecimalNumber(decimal: rounded).doubleValue
    }
}

enum BarcodeUtils {
    static func isDigits(_ s: String) -> Bool { !s.isEmpty && s.allSatisfy { $0.isASCII && $0.isNumber } }

    /// GS1 mod-10 yoxlaması (EAN-8, EAN-13, UPC-A).
    static func gs1CheckOk(_ code: String) -> Bool {
        guard isDigits(code), code.count >= 2 else { return false }
        let digits = code.compactMap { $0.wholeNumberValue }
        let body = digits.dropLast()
        var sum = 0
        for (i, d) in body.reversed().enumerated() { sum += i % 2 == 0 ? d * 3 : d }
        return (10 - sum % 10) % 10 == digits.last!
    }

    static func isEan13(_ s: String) -> Bool { s.count == 13 && gs1CheckOk(s) }
    static func isEan8(_ s: String) -> Bool { s.count == 8 && gs1CheckOk(s) }
    static func isUpcA(_ s: String) -> Bool { s.count == 12 && gs1CheckOk(s) }

    static func upcEtoUpcA(_ upce: String) -> String? {
        guard upce.count == 8, isDigits(upce), upce.first == "0" || upce.first == "1" else { return nil }
        let c = Array(upce)
        let ns = c[0], d = Array(c[1...6]), check = c[7]
        let mp: String
        switch d[5] {
        case "0", "1", "2": mp = "\(d[0])\(d[1])\(d[5])0000\(d[2])\(d[3])\(d[4])"
        case "3": mp = "\(d[0])\(d[1])\(d[2])00000\(d[3])\(d[4])"
        case "4": mp = "\(d[0])\(d[1])\(d[2])\(d[3])00000\(d[4])"
        default: mp = "\(d[0])\(d[1])\(d[2])\(d[3])\(d[4])0000\(d[5])"
        }
        let upca = "\(ns)\(mp)\(check)"
        return isUpcA(upca) ? upca : nil
    }

    /// Skan edilmiş kod üçün bazada yoxlanılacaq variantlar.
    static func lookupCandidates(_ raw: String) -> [String] {
        let code = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        var out: [String] = [code]
        func add(_ s: String) { if !out.contains(s) { out.append(s) } }
        if isDigits(code) {
            if code.count == 12 { add("0" + code) }
            if code.count == 13 && code.hasPrefix("0") { add(String(code.dropFirst())) }
            if code.count == 8, let a = upcEtoUpcA(code) { add(a); add("0" + a) }
            let stripped = String(code.drop(while: { $0 == "0" }))
            if !stripped.isEmpty && stripped != code { add(stripped) }
        }
        return out
    }

    static func restoreLeadingZero(_ code: String) -> String {
        guard isDigits(code) else { return code }
        switch code.count {
        case 12: return (!isUpcA(code) && isEan13("0" + code)) ? "0" + code : code
        case 11: return isUpcA("0" + code) ? "0" + code : code
        case 7: return isEan8("0" + code) ? "0" + code : code
        default: return code
        }
    }

    enum LabelFormat { case ean13, ean8, upcA, code128 }

    static func labelFormat(_ code: String, preference: String) -> LabelFormat? {
        if code.isEmpty { return nil }
        let ascii = code.unicodeScalars.allSatisfy { $0.value >= 32 && $0.value <= 126 }
        switch preference {
        case "CODE128": return ascii ? .code128 : nil
        default:
            if isEan13(code) { return .ean13 }
            if isEan8(code) { return .ean8 }
            if isUpcA(code) { return .upcA }
            return ascii && code.count <= 40 ? .code128 : nil
        }
    }
}
