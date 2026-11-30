import Foundation
import SQLite3

private let SQLITE_TRANSIENT = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

struct DBError: Error, LocalizedError {
    let message: String
    var errorDescription: String? { message }
}

/// Sadə SQLite (lokal, offline) sarğısı.
final class SQLiteDB {
    private var db: OpaquePointer?

    init(path: String) throws {
        if sqlite3_open(path, &db) != SQLITE_OK { throw DBError(message: "Baza açılmadı") }
        exec("PRAGMA journal_mode=WAL")
        exec("PRAGMA foreign_keys=ON")
    }

    deinit { sqlite3_close(db) }

    @discardableResult
    func exec(_ sql: String) -> Bool { sqlite3_exec(db, sql, nil, nil, nil) == SQLITE_OK }

    private func prepare(_ sql: String, _ args: [Any?]) throws -> OpaquePointer {
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK, let s = stmt else {
            throw DBError(message: String(cString: sqlite3_errmsg(db)))
        }
        for (i, a) in args.enumerated() {
            let idx = Int32(i + 1)
            switch a {
            case nil: sqlite3_bind_null(s, idx)
            case let v as String: sqlite3_bind_text(s, idx, v, -1, SQLITE_TRANSIENT)
            case let v as Double: sqlite3_bind_double(s, idx, v)
            case let v as Int: sqlite3_bind_int64(s, idx, Int64(v))
            case let v as Int64: sqlite3_bind_int64(s, idx, v)
            case let v as Bool: sqlite3_bind_int64(s, idx, v ? 1 : 0)
            default: sqlite3_bind_null(s, idx)
            }
        }
        return s
    }

    func run(_ sql: String, _ args: [Any?] = []) throws {
        let s = try prepare(sql, args)
        defer { sqlite3_finalize(s) }
        let rc = sqlite3_step(s)
        if rc != SQLITE_DONE && rc != SQLITE_ROW { throw DBError(message: String(cString: sqlite3_errmsg(db))) }
    }

    func query<T>(_ sql: String, _ args: [Any?] = [], _ map: (Row) -> T) -> [T] {
        guard let s = try? prepare(sql, args) else { return [] }
        defer { sqlite3_finalize(s) }
        var out: [T] = []
        while sqlite3_step(s) == SQLITE_ROW { out.append(map(Row(s: s))) }
        return out
    }

    var lastInsertId: Int64 { sqlite3_last_insert_rowid(db) }

    func transaction(_ body: () throws -> Void) throws {
        exec("BEGIN IMMEDIATE")
        do { try body(); exec("COMMIT") } catch { exec("ROLLBACK"); throw error }
    }

    struct Row {
        let s: OpaquePointer
        func string(_ i: Int32) -> String { sqlite3_column_text(s, i).map { String(cString: $0) } ?? "" }
        func optString(_ i: Int32) -> String? { sqlite3_column_type(s, i) == SQLITE_NULL ? nil : string(i) }
        func double(_ i: Int32) -> Double { sqlite3_column_double(s, i) }
        func optDouble(_ i: Int32) -> Double? { sqlite3_column_type(s, i) == SQLITE_NULL ? nil : double(i) }
        func int(_ i: Int32) -> Int64 { sqlite3_column_int64(s, i) }
    }
}

struct ImportResult { var added = 0, updated = 0, unchanged = 0, deleted = 0 }

enum StoreError: LocalizedError {
    case duplicate(Product)
    var errorDescription: String? {
        switch self { case .duplicate(let p): return "Bu barkod artıq başqa məhsulda var: \(p.name)" }
    }
}

/// Bütün məlumatlar telefonun lokal SQLite bazasında saxlanılır.
final class Store: ObservableObject {
    static let shared = Store()
    let db: SQLiteDB

    @Published private(set) var productCount = 0
    @Published private(set) var queue: [QueueItem] = []
    @Published private(set) var recent: [ScanRecord] = []
    /// Məhsullar dəyişdikdə artır (siyahılar yenilənsin deyə).
    @Published private(set) var revision = 0

    var queueLabelCount: Int { queue.reduce(0) { $0 + $1.copies } }

    private init() {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let path = dir.appendingPathComponent("qiymetcap.sqlite").path
        db = try! SQLiteDB(path: path)
        db.exec("""
        CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, barcode TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL, price REAL NOT NULL, code TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT '',
          search TEXT NOT NULL DEFAULT '', updatedAt INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_products_search ON products(search);
        CREATE TABLE IF NOT EXISTS scan_history (id INTEGER PRIMARY KEY AUTOINCREMENT, barcode TEXT NOT NULL,
          name TEXT, price REAL, found INTEGER NOT NULL, scannedAt INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_scan_time ON scan_history(scannedAt);
        CREATE TABLE IF NOT EXISTS print_queue (barcode TEXT PRIMARY KEY, copies INTEGER NOT NULL, addedAt INTEGER NOT NULL);
        """)
        refresh()
    }

    private static let productCols = "id, barcode, name, price, code, category, updatedAt"
    private static func product(_ r: SQLiteDB.Row, offset: Int32 = 0) -> Product {
        Product(id: r.int(offset), barcode: r.string(offset + 1), name: r.string(offset + 2), price: r.double(offset + 3),
                code: r.string(offset + 4), category: r.string(offset + 5), updatedAt: r.int(offset + 6))
    }

    func refresh() {
        productCount = Int(db.query("SELECT COUNT(*) FROM products") { $0.int(0) }.first ?? 0)
        queue = db.query("""
            SELECT p.id, p.barcode, p.name, p.price, p.code, p.category, p.updatedAt, q.copies, q.addedAt
            FROM print_queue q JOIN products p ON p.barcode = q.barcode ORDER BY q.addedAt DESC
            """) { r in QueueItem(product: Store.product(r), copies: Int(r.int(7)), addedAt: r.int(8)) }
        recent = db.query("SELECT id, barcode, name, price, found, scannedAt FROM scan_history ORDER BY scannedAt DESC LIMIT 500") { r in
            ScanRecord(id: r.int(0), barcode: r.string(1), name: r.optString(2), price: r.optDouble(3), found: r.int(4) != 0, scannedAt: r.int(5))
        }
        revision += 1
    }

    // MARK: Məhsullar

    func search(_ q: String, limit: Int = 3000) -> [Product] {
        let f = TextNorm.fold(q.trimmingCharacters(in: .whitespaces))
        return db.query("SELECT \(Store.productCols) FROM products WHERE (? = '' OR search LIKE '%' || ? || '%') ORDER BY name COLLATE NOCASE LIMIT ?",
                        [f, f, limit]) { Store.product($0) }
    }

    func findByBarcode(_ code: String) -> Product? {
        db.query("SELECT \(Store.productCols) FROM products WHERE barcode = ? LIMIT 1", [code]) { Store.product($0) }.first
    }

    func lookup(_ code: String) -> Product? {
        for c in BarcodeUtils.lookupCandidates(code) { if let p = findByBarcode(c) { return p } }
        return nil
    }

    func product(id: Int64) -> Product? {
        db.query("SELECT \(Store.productCols) FROM products WHERE id = ?", [id]) { Store.product($0) }.first
    }

    func allProducts() -> [Product] { db.query("SELECT \(Store.productCols) FROM products ORDER BY name COLLATE NOCASE") { Store.product($0) } }

    @discardableResult
    func save(_ input: Product) throws -> Product {
        var p = input
        p.barcode = p.barcode.trimmingCharacters(in: .whitespaces)
        p.name = p.name.trimmingCharacters(in: .whitespaces)
        p.code = p.code.trimmingCharacters(in: .whitespaces)
        p.category = p.category.trimmingCharacters(in: .whitespaces)
        p.updatedAt = Fmt.nowMs()
        if let ex = findByBarcode(p.barcode), ex.id != p.id { throw StoreError.duplicate(ex) }
        if p.id == 0 {
            try db.run("INSERT INTO products(barcode,name,price,code,category,search,updatedAt) VALUES(?,?,?,?,?,?,?)",
                       [p.barcode, p.name, p.price, p.code, p.category, p.searchText, p.updatedAt])
            p.id = db.lastInsertId
        } else {
            let old = product(id: p.id)
            try db.run("UPDATE products SET barcode=?,name=?,price=?,code=?,category=?,search=?,updatedAt=? WHERE id=?",
                       [p.barcode, p.name, p.price, p.code, p.category, p.searchText, p.updatedAt, p.id])
            if let old, old.barcode != p.barcode {
                try? db.run("UPDATE print_queue SET barcode=? WHERE barcode=?", [p.barcode, old.barcode])
            }
        }
        refresh()
        return p
    }

    func delete(_ p: Product) {
        try? db.run("DELETE FROM products WHERE id = ?", [p.id])
        try? db.run("DELETE FROM print_queue WHERE barcode = ?", [p.barcode])
        refresh()
    }

    func deleteAllProducts() {
        db.exec("DELETE FROM products; DELETE FROM print_queue;")
        refresh()
    }

    // MARK: Skan tarixçəsi

    func recordScan(_ code: String, _ p: Product?) {
        try? db.run("INSERT INTO scan_history(barcode,name,price,found,scannedAt) VALUES(?,?,?,?,?)",
                    [code, p?.name, p?.price, p != nil, Fmt.nowMs()])
        db.exec("DELETE FROM scan_history WHERE id NOT IN (SELECT id FROM scan_history ORDER BY scannedAt DESC LIMIT 1000)")
        refresh()
    }

    func clearHistory() { db.exec("DELETE FROM scan_history"); refresh() }

    // MARK: Çap siyahısı

    @discardableResult
    func addToQueue(_ barcode: String, n: Int = 1) -> Int {
        let now = Fmt.nowMs()
        try? db.run("INSERT OR IGNORE INTO print_queue(barcode,copies,addedAt) VALUES(?,0,?)", [barcode, now])
        try? db.run("UPDATE print_queue SET copies = copies + ?, addedAt = ? WHERE barcode = ?", [n, now, barcode])
        refresh()
        return queue.first { $0.product.barcode == barcode }?.copies ?? n
    }

    func setQueueCopies(_ barcode: String, _ copies: Int) {
        if copies <= 0 { try? db.run("DELETE FROM print_queue WHERE barcode = ?", [barcode]) }
        else { try? db.run("UPDATE print_queue SET copies = ? WHERE barcode = ?", [min(copies, 999), barcode]) }
        refresh()
    }

    func clearQueue() { db.exec("DELETE FROM print_queue"); refresh() }

    // MARK: Import / bərpa

    func applyImport(_ items: [ParsedRow], replaceAll: Bool) throws -> ImportResult {
        var r = ImportResult()
        let before = productCount
        let now = Fmt.nowMs()
        try db.transaction {
            if replaceAll { db.exec("DELETE FROM products") }
            for it in items {
                if let ex = findByBarcode(it.barcode) {
                    var m = ex
                    m.name = it.name
                    m.price = it.price
                    if !it.code.isEmpty { m.code = it.code }
                    if !it.category.isEmpty { m.category = it.category }
                    if m.name == ex.name && m.price == ex.price && m.code == ex.code && m.category == ex.category {
                        r.unchanged += 1
                    } else {
                        try db.run("UPDATE products SET name=?,price=?,code=?,category=?,search=?,updatedAt=? WHERE id=?",
                                   [m.name, m.price, m.code, m.category, m.searchText, now, m.id])
                        r.updated += 1
                    }
                } else {
                    let p = Product(barcode: it.barcode, name: it.name, price: it.price, code: it.code, category: it.category, updatedAt: now)
                    try db.run("INSERT INTO products(barcode,name,price,code,category,search,updatedAt) VALUES(?,?,?,?,?,?,?)",
                               [p.barcode, p.name, p.price, p.code, p.category, p.searchText, p.updatedAt])
                    r.added += 1
                }
            }
        }
        if replaceAll { r.deleted = max(0, before - r.updated - r.unchanged) }
        refresh()
        return r
    }

    func restore(products: [Product], history: [ScanRecord]) throws {
        try db.transaction {
            db.exec("DELETE FROM products; DELETE FROM scan_history; DELETE FROM print_queue;")
            for p in products {
                try? db.run("INSERT INTO products(barcode,name,price,code,category,search,updatedAt) VALUES(?,?,?,?,?,?,?)",
                            [p.barcode, p.name, p.price, p.code, p.category, p.searchText, p.updatedAt])
            }
            for h in history {
                try db.run("INSERT INTO scan_history(barcode,name,price,found,scannedAt) VALUES(?,?,?,?,?)",
                           [h.barcode, h.name, h.price, h.found, h.scannedAt])
            }
        }
        refresh()
    }

    func allHistory() -> [ScanRecord] { recent }
}
