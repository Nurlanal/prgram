import Foundation

struct ColumnMapping: Equatable {
    var name: Int
    var barcode: Int
    var price: Int
    var code: Int = -1
    var category: Int = -1

    static func colLetter(_ i: Int) -> String {
        var n = i + 1
        var s = ""
        while n > 0 {
            let r = (n - 1) % 26
            s = String(Character(UnicodeScalar(UInt8(65 + r)))) + s
            n = (n - 1) / 26
        }
        return s
    }
}

struct ForcedMapping { var mapping: ColumnMapping; var headerRowIndex: Int? }

struct ImportOptions {
    var hasHeader = true
    var autoDetect = true
    var manual = ColumnMapping(name: 0, barcode: 1, price: 2, code: 3, category: 4)
    var fixLeadingZeros = true
}

struct ParsedRow: Hashable {
    var rowNumber: Int
    var barcode: String
    var name: String
    var price: Double
    var code: String = ""
    var category: String = ""
}

enum ErrorKind: String {
    case noBarcode = "Barkod boşdur"
    case badBarcode = "Barkod düzgün deyil"
    case noName = "Məhsul adı boşdur"
    case noPrice = "Qiymət boşdur"
    case badPrice = "Qiymət düzgün deyil"
    case negativePrice = "Qiymət mənfidir"
}

struct ErrorCount: Hashable { let kind: ErrorKind; let count: Int }
struct RowError: Hashable { var rowNumber: Int; var message: String; var preview: String; var kind: ErrorKind }
struct DuplicateInfo: Hashable { var barcode: String; var rows: [Int]; var keptName: String }

struct ParseOutcome {
    var items: [ParsedRow]
    var errors: [RowError]
    var duplicates: [DuplicateInfo]
    var mapping: ColumnMapping
    var headerRowNumber: Int?
    var dataRows: Int
    var detection: String
    var sampleRows: [RawRow] = []
    var columnCount: Int = 0

    var errorSummary: [ErrorCount] {
        Dictionary(grouping: errors, by: { $0.kind }).map { ErrorCount(kind: $0.key, count: $0.value.count) }.sorted { $0.count > $1.count }
    }
}

enum ProductImportParser {
    private static let barcodeKeys = ["barkod", "barcode", "strixkod", "strix", "штрихкод", "штрих", "ean", "upc", "barkodu", "kodbar", "bar"]
    private static let priceKeys = ["satisqiymeti", "satisqiymet", "qiymet", "qiymeti", "price", "цена", "ценапродажи", "стоимость", "satis", "mebleg", "azn", "manat"]
    private static let codeKeys = ["mehsulkodu", "malkodu", "kod", "code", "sku", "artikul", "артикул", "код", "kodu", "id"]
    private static let categoryKeys = ["kateqoriya", "kategoriya", "category", "qrup", "grup", "группа", "категория", "bolme", "nov"]
    private static let nameKeys = ["mehsuladi", "mehsulunadi", "malinadi", "maladi", "ad", "adi", "name", "productname", "mehsul", "mal", "товар", "наименование", "название", "description", "tesvir", "adlar"]

    private static func norm(_ s: String) -> String { String(TextNorm.fold(s).filter { $0.isLetter || $0.isNumber }) }

    // MARK: Başlığa görə

    static func detectHeader(_ rows: [RawRow]) -> (RawRow, ColumnMapping)? {
        for row in rows.prefix(20) { if let m = mapHeader(row) { return (row, m) } }
        return nil
    }

    private static func mapHeader(_ row: RawRow) -> ColumnMapping? {
        let headers = row.cells.map { norm($0.text) }
        if headers.filter({ !$0.isEmpty }).count < 2 { return nil }
        if row.cells.contains(where: isBarcodeLike) { return nil }
        var used = Set<Int>()
        func find(_ keys: [String]) -> Int {
            for k in keys { if let i = headers.firstIndex(of: k), !used.contains(i) { used.insert(i); return i } }
            for k in keys where k.count >= 3 {
                if let i = headers.indices.first(where: { !used.contains($0) && headers[$0].contains(k) }) { used.insert(i); return i }
            }
            return -1
        }
        let barcode = find(barcodeKeys)
        if barcode < 0 { return nil }
        let price = find(priceKeys)
        let code = find(codeKeys)
        let category = find(categoryKeys)
        let name = find(nameKeys)
        if name < 0 && price < 0 { return nil }
        return ColumnMapping(name: name, barcode: barcode, price: price, code: code, category: category)
    }

    // MARK: Məzmuna görə

    private static func digitsOf(_ c: RawCell) -> String? {
        if let n = c.number {
            if n < 0 || abs(n - n.rounded(.down)) > 1e-9 { return nil }
            return c.text.components(separatedBy: ".").first
        }
        var t = c.text.trimmingCharacters(in: .whitespaces)
        if t.hasPrefix("'") { t.removeFirst() }
        t = t.replacingOccurrences(of: " ", with: "")
        return BarcodeUtils.isDigits(t) ? t : nil
    }

    private static func isBarcodeLike(_ c: RawCell) -> Bool { (digitsOf(c)?.count ?? 0) >= 7 && (digitsOf(c)?.count ?? 0) <= 14 }

    private static func isPriceLike(_ c: RawCell) -> Bool {
        let t = c.text.trimmingCharacters(in: .whitespaces)
        if t.isEmpty { return false }
        if let d = digitsOf(c), d.count >= 7 { return false }
        if c.number == nil && t.filter({ $0.isLetter }).count > 4 { return false }
        guard let v = parsePriceCell(c) else { return false }
        return v > 0 && v < 1_000_000
    }

    private static func hasFraction(_ c: RawCell) -> Bool {
        guard let v = parsePriceCell(c) else { return false }
        return abs(v - v.rounded(.down)) > 1e-9
    }

    private static func isNameLike(_ c: RawCell) -> Bool { c.number == nil && c.text.filter({ $0.isLetter }).count >= 2 }

    static func detectByContent(_ rows: [RawRow]) -> (Int?, ColumnMapping)? {
        let sample = Array(rows.prefix(300))
        guard !sample.isEmpty else { return nil }
        let cols = sample.map { $0.cells.count }.max() ?? 0
        if cols < 2 { return nil }
        func frac(_ col: Int, _ pred: (RawCell) -> Bool) -> Double {
            let nonEmpty = sample.map { $0.cell(col) }.filter { !$0.text.trimmingCharacters(in: .whitespaces).isEmpty }
            if nonEmpty.count < max(1, sample.count / 4) { return 0 }
            return Double(nonEmpty.filter(pred).count) / Double(sample.count)
        }
        let bScores = (0..<cols).map { c -> Double in
            frac(c, isBarcodeLike) + 0.5 * frac(c) { cell in
                guard let d = digitsOf(cell) else { return false }
                return BarcodeUtils.gs1CheckOk(BarcodeUtils.restoreLeadingZero(d))
            }
        }
        guard let barcode = bScores.indices.max(by: { bScores[$0] < bScores[$1] }), bScores[barcode] >= 0.3 else { return nil }
        let pScores = (0..<cols).map { c -> Double in c == barcode ? -1 : frac(c, isPriceLike) + 0.4 * frac(c, hasFraction) }
        guard let price = firstMax(pScores), pScores[price] >= 0.3 else { return nil }
        let nScores = (0..<cols).map { c -> Double in
            if c == barcode || c == price { return -1 }
            let avg = Double(sample.map { $0.cell(c).text.count }.reduce(0, +)) / Double(sample.count)
            return frac(c, isNameLike) + min(avg / 40, 0.5)
        }
        guard let name = firstMax(nScores), nScores[name] >= 0.3 else { return nil }
        let firstData = sample.firstIndex { isBarcodeLike($0.cell(barcode)) } ?? 0
        let header: Int? = firstData > 0 ? sample[firstData - 1].index : nil
        return (header, ColumnMapping(name: name, barcode: barcode, price: price))
    }

    /// Ən böyük dəyərin ilk indeksi.
    private static func firstMax(_ a: [Double]) -> Int? {
        guard !a.isEmpty else { return nil }
        var best = 0
        for i in a.indices where a[i] > a[best] { best = i }
        return best
    }

    // MARK: Əsas parse

    static func parse(_ sheet: RawSheet, _ opt: ImportOptions, forced: ForcedMapping? = nil) throws -> ParseOutcome {
        let rows = sheet.rows.filter { !$0.isBlank }
        guard !rows.isEmpty else { throw ImportError("Faylda məlumat yoxdur") }
        let sample = Array(rows.prefix(8))
        let colCount = rows.prefix(300).map { $0.cells.count }.max() ?? 0
        func finish(_ o: ParseOutcome) -> ParseOutcome { var x = o; x.sampleRows = sample; x.columnCount = colCount; return x }

        if let f = forced { return finish(parseWith(rows, f.mapping, f.headerRowIndex, opt, "əl ilə")) }

        var candidates: [ParseOutcome] = []
        if opt.autoDetect {
            if case let (hdr, m)? = detectHeader(rows) { candidates.append(parseWith(rows, m, hdr.index, opt, "başlıq")) }
            if case let (hdr, m)? = detectByContent(rows) { candidates.append(parseWith(rows, m, hdr, opt, "məzmun")) }
        }
        let manualHeader: Int? = opt.hasHeader ? rows[0].index : nil
        let m = opt.manual
        if m.name >= 0 && m.barcode >= 0 && m.price >= 0 { candidates.append(parseWith(rows, m, manualHeader, opt, "parametrlər")) }
        if candidates.isEmpty {
            candidates.append(parseWith(rows, ColumnMapping(name: 0, barcode: 1, price: 2), manualHeader, opt, "tanınmadı"))
        }
        var best = candidates[0]
        for c in candidates.dropFirst() where c.items.count > best.items.count { best = c }
        return finish(best)
    }

    private static func parseWith(_ rows: [RawRow], _ mapping: ColumnMapping, _ headerRowIndex: Int?, _ opt: ImportOptions, _ detection: String) -> ParseOutcome {
        let dataRows = headerRowIndex.map { h in rows.filter { $0.index > h } } ?? rows
        var errors: [RowError] = []
        var order: [String] = []
        var byBarcode: [String: ParsedRow] = [:]
        var dupRows: [String: [Int]] = [:]

        for row in dataRows {
            let rn = row.index + 1
            let preview = String(row.cells.prefix(8).map { $0.text }.joined(separator: " | ").prefix(140))
            let name = mapping.name >= 0
                ? row.cell(mapping.name).text.split(whereSeparator: { $0.isWhitespace }).joined(separator: " ") : ""
            let bCell = mapping.barcode >= 0 ? row.cell(mapping.barcode) : .empty
            let pCell = mapping.price >= 0 ? row.cell(mapping.price) : .empty

            let bc = normalizeBarcode(bCell, opt.fixLeadingZeros)
            if let e = bc.error {
                errors.append(RowError(rowNumber: rn, message: e, preview: preview, kind: bCell.text.trimmingCharacters(in: .whitespaces).isEmpty ? .noBarcode : .badBarcode))
                continue
            }
            if name.isEmpty { errors.append(RowError(rowNumber: rn, message: "Məhsul adı boşdur", preview: preview, kind: .noName)); continue }
            guard let price = parsePriceCell(pCell) else {
                if pCell.text.trimmingCharacters(in: .whitespaces).isEmpty {
                    errors.append(RowError(rowNumber: rn, message: "Qiymət boşdur", preview: preview, kind: .noPrice))
                } else {
                    errors.append(RowError(rowNumber: rn, message: "Qiymət düzgün deyil: \"\(pCell.text)\"", preview: preview, kind: .badPrice))
                }
                continue
            }
            if price < 0 { errors.append(RowError(rowNumber: rn, message: "Qiymət mənfi ola bilməz", preview: preview, kind: .negativePrice)); continue }
            let code = mapping.code >= 0 ? cleanText(row.cell(mapping.code)) : ""
            let category = mapping.category >= 0 ? row.cell(mapping.category).text.trimmingCharacters(in: .whitespaces) : ""
            let p = ParsedRow(rowNumber: rn, barcode: bc.value!, name: name, price: price, code: code, category: category)
            if let prev = byBarcode[p.barcode] {
                dupRows[p.barcode, default: [prev.rowNumber]].append(rn)
                order.removeAll { $0 == p.barcode }
            }
            byBarcode[p.barcode] = p
            order.append(p.barcode)
        }
        let dups = dupRows.map { DuplicateInfo(barcode: $0.key, rows: $0.value, keptName: byBarcode[$0.key]?.name ?? "") }
        return ParseOutcome(items: order.compactMap { byBarcode[$0] }, errors: errors, duplicates: dups, mapping: mapping,
                            headerRowNumber: headerRowIndex.map { $0 + 1 }, dataRows: dataRows.count, detection: detection)
    }

    static func normalizeBarcode(_ cell: RawCell, _ fix: Bool) -> (value: String?, error: String?) {
        if let n = cell.number {
            if n < 0 || abs(n - n.rounded(.down)) > 1e-9 { return (nil, "Barkod düzgün deyil: \(cell.text)") }
            var s = cell.text.components(separatedBy: ".").first ?? cell.text
            if fix { s = BarcodeUtils.restoreLeadingZero(s) }
            return s == "0" || s.isEmpty ? (nil, "Barkod boşdur") : (s, nil)
        }
        var s = cell.text.trimmingCharacters(in: .whitespaces)
        if s.isEmpty { return (nil, "Barkod boşdur") }
        if s.range(of: "^\\d+([.,]\\d+)?[eE]\\+?\\d+$", options: .regularExpression) != nil {
            return (nil, "Barkod elmi formatdadır (\(s)). Excel-də sütunu \"Mətn\" formatına keçirin")
        }
        if s.hasPrefix("'") { s.removeFirst() }
        s = s.replacingOccurrences(of: " ", with: "").replacingOccurrences(of: "\u{00A0}", with: "")
        if s.hasSuffix(".0") && BarcodeUtils.isDigits(String(s.dropLast(2))) { s = String(s.dropLast(2)) }
        if s.isEmpty { return (nil, "Barkod boşdur") }
        if s.count > 64 || s.contains(where: { $0.isWhitespace }) { return (nil, "Barkod düzgün deyil: \(s)") }
        return (s, nil)
    }

    static func parsePriceCell(_ c: RawCell) -> Double? {
        if let n = c.number { return (n * 100).rounded() / 100 }
        return Fmt.parsePrice(c.text)
    }

    private static func cleanText(_ c: RawCell) -> String {
        let t = c.text.trimmingCharacters(in: .whitespaces)
        return c.number != nil && t.hasSuffix(".0") ? String(t.dropLast(2)) : t
    }
}
