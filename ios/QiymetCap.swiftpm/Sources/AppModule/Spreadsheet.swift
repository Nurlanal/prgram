import Foundation
import Compression

struct RawCell: Hashable {
    var text: String
    var number: Double? = nil
    static let empty = RawCell(text: "")
}

/// [index] — Excel sətir nömrəsi (0-dan).
struct RawRow: Hashable {
    var index: Int
    var cells: [RawCell]
    func cell(_ c: Int) -> RawCell { c >= 0 && c < cells.count ? cells[c] : .empty }
    var isBlank: Bool { cells.allSatisfy { $0.text.trimmingCharacters(in: .whitespaces).isEmpty } }
}

struct RawSheet {
    var name: String
    var rows: [RawRow]
    var format: String
}

struct ImportError: LocalizedError {
    let message: String
    init(_ m: String) { message = m }
    var errorDescription: String? { message }
}

enum SpreadsheetReader {
    static func read(data: Data, fileName: String) throws -> RawSheet {
        guard data.count > 4 else { throw ImportError("Fayl boşdur") }
        let b = [UInt8](data.prefix(4))
        if b[0] == 0x50 && b[1] == 0x4B { return try XlsxReader.read(data) }
        if b[0] == 0xD0 && b[1] == 0xCF && b[2] == 0x11 && b[3] == 0xE0 {
            throw ImportError("Köhnə .xls formatı iOS versiyasında dəstəklənmir. Faylı Excel-də \"Fayl → Saxla kimi → .xlsx\" ilə yadda saxlayıb yenidən seçin.")
        }
        return try CsvReader.read(data)
    }
}

// MARK: - ZIP (xlsx bir ZIP arxividir)

enum ZipReader {
    private static func u16(_ d: [UInt8], _ o: Int) -> Int { Int(d[o]) | Int(d[o + 1]) << 8 }
    private static func u32(_ d: [UInt8], _ o: Int) -> Int { Int(d[o]) | Int(d[o + 1]) << 8 | Int(d[o + 2]) << 16 | Int(d[o + 3]) << 24 }

    /// Seçilmiş faylları çıxarır (adlar kiçik hərflə).
    static func extract(_ data: Data, filter: (String) -> Bool) throws -> [String: Data] {
        let d = [UInt8](data)
        guard d.count >= 22 else { throw ImportError("Fayl düzgün Excel (.xlsx) faylı deyil") }
        // End of central directory
        var eocd = -1
        var i = d.count - 22
        let stop = max(0, d.count - 22 - 65_557)
        while i >= stop {
            if d[i] == 0x50 && d[i + 1] == 0x4B && d[i + 2] == 0x05 && d[i + 3] == 0x06 { eocd = i; break }
            i -= 1
        }
        guard eocd >= 0 else { throw ImportError("Fayl düzgün Excel (.xlsx) faylı deyil") }
        let count = u16(d, eocd + 10)
        var p = u32(d, eocd + 16)
        var out: [String: Data] = [:]
        for _ in 0..<count {
            guard p + 46 <= d.count, u32(d, p) == 0x0201_4B50 else { break }
            let method = u16(d, p + 10)
            let compSize = u32(d, p + 20)
            let size = u32(d, p + 24)
            let nameLen = u16(d, p + 28)
            let extraLen = u16(d, p + 30)
            let commentLen = u16(d, p + 32)
            let localOffset = u32(d, p + 42)
            let name = String(decoding: d[(p + 46)..<(p + 46 + nameLen)], as: UTF8.self)
            p += 46 + nameLen + extraLen + commentLen
            let key = name.hasPrefix("/") ? String(name.dropFirst()).lowercased() : name.lowercased()
            guard filter(key), localOffset + 30 <= d.count else { continue }
            let lnl = u16(d, localOffset + 26)
            let lel = u16(d, localOffset + 28)
            let start = localOffset + 30 + lnl + lel
            guard start + compSize <= d.count else { continue }
            let comp = Array(d[start..<(start + compSize)])
            switch method {
            case 0: out[key] = Data(comp)
            case 8: out[key] = try inflate(comp, size: size)
            default: throw ImportError("Dəstəklənməyən sıxılma üsulu (\(method))")
            }
        }
        return out
    }

    /// Raw DEFLATE açılması (Apple Compression: COMPRESSION_ZLIB = raw deflate).
    private static func inflate(_ src: [UInt8], size: Int) throws -> Data {
        if size == 0 { return Data() }
        var dst = [UInt8](repeating: 0, count: size)
        let n = dst.withUnsafeMutableBufferPointer { dp in
            src.withUnsafeBufferPointer { sp in
                compression_decode_buffer(dp.baseAddress!, size, sp.baseAddress!, src.count, nil, COMPRESSION_ZLIB)
            }
        }
        guard n > 0 else { throw ImportError("Excel faylı açılmadı (zədələnmiş arxiv)") }
        return Data(dst.prefix(n))
    }
}

// MARK: - XLSX

enum XlsxReader {
    static func read(_ data: Data) throws -> RawSheet {
        let files = try ZipReader.extract(data) { k in
            k == "xl/workbook.xml" || k == "xl/_rels/workbook.xml.rels" || k == "xl/sharedstrings.xml" ||
                (k.hasPrefix("xl/worksheets/") && k.hasSuffix(".xml"))
        }
        guard !files.isEmpty else { throw ImportError("Fayl düzgün Excel (.xlsx) faylı deyil") }
        let shared = files["xl/sharedstrings.xml"].map { SharedStringsParser.parse($0) } ?? []
        let sheets = orderedSheets(files)
        guard !sheets.isEmpty else { throw ImportError("Excel faylında vərəq tapılmadı") }
        var first: RawSheet?
        for (title, path) in sheets {
            guard let bytes = files[path] else { continue }
            let rows = SheetParser.parse(bytes, shared: shared)
            let sh = RawSheet(name: title, rows: rows, format: "XLSX")
            if first == nil { first = sh }
            if rows.contains(where: { !$0.isBlank }) { return sh }
        }
        if let first { return first }
        throw ImportError("Excel faylında vərəq tapılmadı")
    }

    private static func orderedSheets(_ files: [String: Data]) -> [(String, String)] {
        var rels: [String: String] = [:]
        if let r = files["xl/_rels/workbook.xml.rels"] {
            for a in ElementCollector.collect(r, element: "Relationship") {
                guard let id = a["Id"], var target = a["Target"] else { continue }
                target = target.hasPrefix("/") ? String(target.dropFirst()) : "xl/" + target
                rels[id] = target.lowercased()
            }
        }
        var out: [(String, String)] = []
        if let wb = files["xl/workbook.xml"] {
            for a in ElementCollector.collect(wb, element: "sheet") {
                let title = a["name"] ?? "Sheet"
                let rid = a.first { $0.key == "id" || $0.key.hasSuffix(":id") }?.value
                if let rid, let path = rels[rid] { out.append((title, path)) }
            }
        }
        if out.isEmpty {
            out = files.keys.filter { $0.hasPrefix("xl/worksheets/") }.sorted().map { ($0, $0) }
        }
        return out
    }

    /// "AB12" → 27
    static func columnIndex(_ ref: String) -> Int {
        var col = 0
        var any = false
        for ch in ref.uppercased() {
            guard let a = ch.asciiValue, a >= 65, a <= 90 else { break }
            col = col * 26 + Int(a - 64)
            any = true
        }
        return any ? col - 1 : -1
    }

    static func numericCell(_ raw: String) -> RawCell {
        let t = raw.trimmingCharacters(in: .whitespaces)
        if t.isEmpty { return .empty }
        guard let dec = Decimal(string: t, locale: Locale(identifier: "en_US_POSIX")) else { return RawCell(text: t) }
        let plain = NSDecimalNumber(decimal: dec).stringValue
        return RawCell(text: plain, number: NSDecimalNumber(decimal: dec).doubleValue)
    }
}

/// Müəyyən adlı elementlərin atributlarını toplayır.
private final class ElementCollector: NSObject, XMLParserDelegate {
    let element: String
    var result: [[String: String]] = []
    init(element: String) { self.element = element }

    static func collect(_ data: Data, element: String) -> [[String: String]] {
        let p = XMLParser(data: data)
        let c = ElementCollector(element: element)
        p.shouldProcessNamespaces = true
        p.delegate = c
        p.parse()
        return c.result
    }

    func parser(_ parser: XMLParser, didStartElement elementName: String, namespaceURI: String?, qualifiedName qName: String?, attributes attributeDict: [String: String] = [:]) {
        if elementName == element { result.append(attributeDict) }
    }
}

private final class SharedStringsParser: NSObject, XMLParserDelegate {
    var list: [String] = []
    var buf = ""
    var inSi = false, inT = false
    var phonetic = 0

    static func parse(_ data: Data) -> [String] {
        let p = XMLParser(data: data)
        let d = SharedStringsParser()
        p.shouldProcessNamespaces = true
        p.delegate = d
        p.parse()
        return d.list
    }

    func parser(_ parser: XMLParser, didStartElement e: String, namespaceURI: String?, qualifiedName qName: String?, attributes: [String: String] = [:]) {
        switch e {
        case "si": inSi = true; buf = ""
        case "rPh": phonetic += 1
        case "t": if inSi && phonetic == 0 { inT = true }
        default: break
        }
    }

    func parser(_ parser: XMLParser, foundCharacters string: String) { if inT { buf += string } }

    func parser(_ parser: XMLParser, didEndElement e: String, namespaceURI: String?, qualifiedName qName: String?) {
        switch e {
        case "si": list.append(buf); inSi = false
        case "rPh": phonetic -= 1
        case "t": inT = false
        default: break
        }
    }
}

private final class SheetParser: NSObject, XMLParserDelegate {
    let shared: [String]
    var rows: [Int: [Int: RawCell]] = [:]
    var rowIdx = -1, colIdx = -1
    var cellType: String?
    var inCell = false, inV = false, inIs = false, inT = false
    var v = "", isText = ""

    init(shared: [String]) { self.shared = shared }

    static func parse(_ data: Data, shared: [String]) -> [RawRow] {
        let p = XMLParser(data: data)
        let d = SheetParser(shared: shared)
        p.shouldProcessNamespaces = true
        p.delegate = d
        p.parse()
        return d.rows.keys.sorted().map { r in
            let cols = d.rows[r]!
            let maxCol = cols.keys.max() ?? -1
            return RawRow(index: r, cells: (0...max(maxCol, 0)).map { cols[$0] ?? .empty })
        }
    }

    func parser(_ parser: XMLParser, didStartElement e: String, namespaceURI: String?, qualifiedName qName: String?, attributes a: [String: String] = [:]) {
        switch e {
        case "row":
            if let r = a["r"].flatMap(Int.init) { rowIdx = r - 1 } else { rowIdx += 1 }
            colIdx = -1
        case "c":
            inCell = true
            if let ref = a["r"] {
                let c = XlsxReader.columnIndex(ref)
                colIdx = c >= 0 ? c : colIdx + 1
                if let r = Int(ref.drop(while: { $0.isLetter })) { rowIdx = r - 1 }
            } else { colIdx += 1 }
            cellType = a["t"]
            v = ""; isText = ""
        case "v": if inCell { inV = true }
        case "is": if inCell { inIs = true }
        case "t": if inIs { inT = true }
        default: break
        }
    }

    func parser(_ parser: XMLParser, foundCharacters string: String) {
        if inV { v += string } else if inT { isText += string }
    }

    func parser(_ parser: XMLParser, didEndElement e: String, namespaceURI: String?, qualifiedName qName: String?) {
        switch e {
        case "v": inV = false
        case "t": inT = false
        case "is": inIs = false
        case "c":
            inCell = false
            let cell: RawCell
            switch cellType {
            case "s": cell = RawCell(text: Int(v.trimmingCharacters(in: .whitespaces)).flatMap { $0 >= 0 && $0 < shared.count ? shared[$0] : nil } ?? "")
            case "inlineStr": cell = RawCell(text: isText)
            case "str", "e": cell = RawCell(text: v)
            case "b": cell = RawCell(text: v.trimmingCharacters(in: .whitespaces) == "1" ? "TRUE" : "FALSE")
            default: cell = XlsxReader.numericCell(v)
            }
            if !cell.text.isEmpty && rowIdx >= 0 && colIdx >= 0 {
                rows[rowIdx, default: [:]][colIdx] = cell
            }
        default: break
        }
    }
}

// MARK: - CSV

enum CsvReader {
    static func read(_ data: Data) throws -> RawSheet {
        var text = String(data: data, encoding: .utf8) ?? String(data: data, encoding: .windowsCP1254) ?? String(decoding: data, as: UTF8.self)
        if text.hasPrefix("\u{FEFF}") { text.removeFirst() }
        if text.trimmingCharacters(in: .whitespacesAndNewlines).hasPrefix("<") {
            throw ImportError("Fayl formatı tanınmadı. Faylı Excel-də .xlsx kimi yadda saxlayın.")
        }
        let lines = text.components(separatedBy: CharacterSet.newlines)
        let d = detectDelimiter(Array(lines.prefix(20)))
        var rows: [RawRow] = []
        for (i, line) in lines.enumerated() where !line.trimmingCharacters(in: .whitespaces).isEmpty {
            rows.append(RawRow(index: i, cells: splitLine(line, d).map { RawCell(text: $0.trimmingCharacters(in: .whitespaces)) }))
        }
        guard !rows.isEmpty else { throw ImportError("Faylda məlumat tapılmadı") }
        return RawSheet(name: "CSV", rows: rows, format: "CSV")
    }

    private static func detectDelimiter(_ lines: [String]) -> Character {
        let c: [Character] = [";", "\t", ",", "|"]
        return c.max { a, b in lines.reduce(0) { $0 + $1.filter { $0 == a }.count } < lines.reduce(0) { $0 + $1.filter { $0 == b }.count } } ?? ";"
    }

    static func splitLine(_ line: String, _ d: Character) -> [String] {
        var out: [String] = []
        var cur = ""
        var quoted = false
        let chars = Array(line)
        var i = 0
        while i < chars.count {
            let ch = chars[i]
            if quoted && ch == "\"" && i + 1 < chars.count && chars[i + 1] == "\"" { cur.append("\""); i += 1 }
            else if ch == "\"" { quoted.toggle() }
            else if ch == d && !quoted { out.append(cur); cur = "" }
            else { cur.append(ch) }
            i += 1
        }
        out.append(cur)
        return out
    }
}

// MARK: - XLSX export

/// Sadə .xlsx yazıcı (ZIP "stored" + minimal OOXML). Excel, Numbers, Google Sheets açır.
enum XlsxWriter {
    static func products(_ list: [Product]) -> Data {
        var rows: [[Cell]] = [[.text("Məhsul adı"), .text("Barkod"), .text("Satış qiyməti"), .text("Məhsul kodu"), .text("Kateqoriya")]]
        for p in list {
            rows.append([.text(p.name), .text(p.barcode), .number(p.price), .text(p.code), .text(p.category)])
        }
        return workbook(sheetName: "Məhsullar", rows: rows)
    }

    enum Cell { case text(String), number(Double) }

    private static func esc(_ s: String) -> String {
        var o = ""
        for ch in s.unicodeScalars {
            switch ch {
            case "&": o += "&amp;"
            case "<": o += "&lt;"
            case ">": o += "&gt;"
            case "\"": o += "&quot;"
            default:
                if ch.value < 0x20 && ch != "\t" && ch != "\n" && ch != "\r" { continue }
                o.unicodeScalars.append(ch)
            }
        }
        return o
    }

    static func workbook(sheetName: String, rows: [[Cell]]) -> Data {
        var sheet = #"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="36" customWidth="1"/><col min="2" max="2" width="18" customWidth="1"/><col min="3" max="5" width="14" customWidth="1"/></cols><sheetData>"#
        for (r, row) in rows.enumerated() {
            sheet += "<row r=\"\(r + 1)\">"
            for (c, cell) in row.enumerated() {
                let ref = ColumnMapping.colLetter(c) + String(r + 1)
                switch cell {
                case .text(let t): sheet += "<c r=\"\(ref)\" t=\"inlineStr\"><is><t xml:space=\"preserve\">\(esc(t))</t></is></c>"
                case .number(let n): sheet += "<c r=\"\(ref)\"><v>\(Fmt.price(n))</v></c>"
                }
            }
            sheet += "</row>"
        }
        sheet += "</sheetData></worksheet>"

        let files: [(String, String)] = [
            ("[Content_Types].xml", #"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>"#),
            ("_rels/.rels", #"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>"#),
            ("xl/workbook.xml", #"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name=""# + esc(sheetName) + #"" sheetId="1" r:id="rId1"/></sheets></workbook>"#),
            ("xl/_rels/workbook.xml.rels", #"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>"#),
            ("xl/worksheets/sheet1.xml", sheet),
        ]
        return ZipWriter.stored(files.map { ($0.0, Data($0.1.utf8)) })
    }
}

/// Sıxılmamış ("stored") ZIP arxivi yazır.
enum ZipWriter {
    private static let crcTable: [UInt32] = (0..<256).map { i -> UInt32 in
        var c = UInt32(i)
        for _ in 0..<8 { c = (c & 1) != 0 ? 0xEDB8_8320 ^ (c >> 1) : c >> 1 }
        return c
    }

    static func crc32(_ d: Data) -> UInt32 {
        var c: UInt32 = 0xFFFF_FFFF
        for b in d { c = crcTable[Int((c ^ UInt32(b)) & 0xFF)] ^ (c >> 8) }
        return c ^ 0xFFFF_FFFF
    }

    private static func le16(_ v: Int) -> [UInt8] { [UInt8(v & 0xFF), UInt8((v >> 8) & 0xFF)] }
    private static func le32(_ v: UInt32) -> [UInt8] { [UInt8(v & 0xFF), UInt8((v >> 8) & 0xFF), UInt8((v >> 16) & 0xFF), UInt8((v >> 24) & 0xFF)] }

    static func stored(_ files: [(String, Data)]) -> Data {
        var out = Data()
        var central = Data()
        for (name, data) in files {
            let nameBytes = Array(name.utf8)
            let crc = crc32(data)
            let offset = UInt32(out.count)
            let size = UInt32(data.count)
            // Local file header
            var local: [UInt8] = le32(0x0403_4B50)
            local += le16(20); local += le16(0x0800); local += le16(0); local += le16(0); local += le16(0x21)
            local += le32(crc); local += le32(size); local += le32(size)
            local += le16(nameBytes.count); local += le16(0)
            out.append(contentsOf: local)
            out.append(contentsOf: nameBytes)
            out.append(data)
            // Central directory
            var cd: [UInt8] = le32(0x0201_4B50)
            cd += le16(20); cd += le16(20); cd += le16(0x0800); cd += le16(0); cd += le16(0); cd += le16(0x21)
            cd += le32(crc); cd += le32(size); cd += le32(size)
            cd += le16(nameBytes.count); cd += le16(0); cd += le16(0); cd += le16(0); cd += le16(0)
            cd += le32(0); cd += le32(offset)
            central.append(contentsOf: cd)
            central.append(contentsOf: nameBytes)
        }
        let cdOffset = UInt32(out.count)
        out.append(central)
        var end: [UInt8] = le32(0x0605_4B50)
        end += le16(0); end += le16(0); end += le16(files.count); end += le16(files.count)
        end += le32(UInt32(central.count)); end += le32(cdOffset); end += le16(0)
        out.append(contentsOf: end)
        return out
    }
}
