import SwiftUI
import UniformTypeIdentifiers

enum RowStatus { case new, update, same }
struct PreviewRow: Identifiable { let row: ParsedRow; let status: RowStatus; let oldPrice: Double?; var id: Int { row.rowNumber } }

final class ImportModel: ObservableObject {
    enum Phase { case idle, loading(String), preview, done, failed(String) }
    @Published var phase: Phase = .idle
    @Published var fileName = ""
    @Published var outcome: ParseOutcome?
    @Published var rows: [PreviewRow] = []
    @Published var result: ImportResult?
    @Published var replaced = false
    @Published var existingTotal = 0
    private var sheet: RawSheet?

    var newCount: Int { rows.filter { $0.status == .new }.count }
    var updateCount: Int { rows.filter { $0.status == .update }.count }
    var sameCount: Int { rows.filter { $0.status == .same }.count }

    private func options(_ s: AppSettings) -> ImportOptions {
        ImportOptions(hasHeader: s.importHasHeader, autoDetect: s.importAutoDetect,
                      manual: ColumnMapping(name: s.colName - 1, barcode: s.colBarcode - 1, price: s.colPrice - 1, code: s.colCode - 1, category: s.colCategory - 1),
                      fixLeadingZeros: s.importFixLeadingZeros)
    }

    @MainActor
    func load(_ url: URL, settings: AppSettings, store: Store) {
        phase = .loading("Fayl oxunur…")
        let access = url.startAccessingSecurityScopedResource()
        let name = url.lastPathComponent
        fileName = name
        let opt = options(settings)
        Task.detached(priority: .userInitiated) {
            defer { if access { url.stopAccessingSecurityScopedResource() } }
            do {
                let data = try Data(contentsOf: url)
                let sheet = try SpreadsheetReader.read(data: data, fileName: name)
                let outcome = try ProductImportParser.parse(sheet, opt)
                await MainActor.run {
                    self.sheet = sheet
                    self.show(outcome, store: store)
                }
            } catch {
                await MainActor.run { self.phase = .failed(error.localizedDescription) }
            }
        }
    }

    @MainActor
    func remap(_ forced: ForcedMapping, settings: SettingsStore, store: Store) {
        guard let sheet else { return }
        let m = forced.mapping
        settings.s.colName = m.name + 1; settings.s.colBarcode = m.barcode + 1; settings.s.colPrice = m.price + 1
        settings.s.colCode = m.code + 1; settings.s.colCategory = m.category + 1
        settings.s.importHasHeader = forced.headerRowIndex != nil
        do { show(try ProductImportParser.parse(sheet, options(settings.s), forced: forced), store: store) }
        catch { phase = .failed(error.localizedDescription) }
    }

    @MainActor
    private func show(_ o: ParseOutcome, store: Store) {
        let existing = Dictionary(store.allProducts().map { ($0.barcode, $0) }, uniquingKeysWith: { a, _ in a })
        existingTotal = existing.count
        rows = o.items.map { r in
            guard let ex = existing[r.barcode] else { return PreviewRow(row: r, status: .new, oldPrice: nil) }
            let same = ex.name == r.name && ex.price == r.price && (r.code.isEmpty || r.code == ex.code) && (r.category.isEmpty || r.category == ex.category)
            return PreviewRow(row: r, status: same ? .same : .update, oldPrice: ex.price)
        }
        outcome = o
        phase = .preview
    }

    @MainActor
    func confirm(replaceAll: Bool, store: Store, settings: SettingsStore) {
        guard let o = outcome else { return }
        phase = .loading("Bazaya yazılır…")
        do {
            result = try store.applyImport(o.items, replaceAll: replaceAll)
            replaced = replaceAll
            settings.s.lastImportAt = Fmt.nowMs()
            phase = .done
        } catch { phase = .failed("Bazaya yazmaq alınmadı: \(error.localizedDescription)") }
    }

    func reset() { phase = .idle; sheet = nil; outcome = nil; rows = [] }
}

struct ImportView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @EnvironmentObject var router: Router
    @StateObject private var model = ImportModel()
    @State private var picking = false
    @State private var replaceAll = false
    @State private var confirmReplace = false
    @State private var tab = 0
    @State private var columnSheet = false

    private let types: [UTType] = [
        UTType(filenameExtension: "xlsx") ?? .data, UTType(filenameExtension: "xls") ?? .data, .commaSeparatedText, .plainText, .data,
    ]

    var body: some View {
        Group {
            switch model.phase {
            case .idle: idle
            case .loading(let t): VStack(spacing: 12) { ProgressView(); Text(t).font(.headline) }
            case .preview: preview
            case .done: done
            case .failed(let m):
                VStack(spacing: 14) {
                    IconBubble(icon: "exclamationmark.triangle.fill", color: Theme.red, size: 72)
                    Text("Import alınmadı").font(.title3.bold())
                    Text(m).foregroundColor(.secondary).multilineTextAlignment(.center)
                    BigButton(title: "BAŞQA FAYL SEÇ", icon: "doc") { picking = true }
                }.padding(24)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Theme.background)
        .navigationTitle("Excel import")
        .navigationBarTitleDisplayMode(.inline)
        .fileImporter(isPresented: $picking, allowedContentTypes: types) { r in
            if case .success(let url) = r { model.load(url, settings: settings.s, store: store) }
        }
        .sheet(isPresented: $columnSheet) {
            if let o = model.outcome {
                ColumnPickerSheet(outcome: o) { f in model.remap(f, settings: settings, store: store) }
            }
        }
    }

    private var idle: some View {
        ScrollView {
            VStack(spacing: 16) {
                VStack(spacing: 10) {
                    IconBubble(icon: "square.and.arrow.down.fill", color: Theme.green, size: 72)
                    Text("Excel faylından məhsul yüklə").font(.title3.bold())
                    Text("Dəstəklənir: .xlsx, .csv\nİmportdan əvvəl siyahını yoxlaya biləcəksiniz.").foregroundColor(.secondary).multilineTextAlignment(.center)
                    BigButton(title: "EXCEL FAYLI SEÇ", icon: "doc.badge.plus") { picking = true }
                }.padding(20).card()
                VStack(alignment: .leading, spacing: 8) {
                    tip("Başlıq və sütunlar avtomatik tanınır (\"Məhsul adı\", \"Barkod\", \"Qiymət\", \"Məhsul kodu\", \"Kateqoriya\"; rus/ingilis adları da olar).")
                    tip("Tanınmasa, önizləmədə \"Sütunları dəyiş\" ilə özünüz seçə bilərsiniz.")
                    tip("Barkod sütununu Excel-də \"Mətn\" formatında saxlamaq tövsiyə olunur.")
                    tip("Köhnə .xls faylını Excel-də .xlsx kimi yadda saxlayın.")
                    tip("Faylı iCloud Drive, \"Fayllar\" və ya AirDrop ilə telefona köçürün.")
                }.padding(16).frame(maxWidth: .infinity, alignment: .leading).card()
            }.padding(16)
        }
    }

    private func tip(_ t: String) -> some View {
        HStack(alignment: .top) { Text("•").bold().foregroundColor(Theme.green); Text(t).font(.subheadline) }
    }

    private var preview: some View {
        let o = model.outcome!
        return VStack(spacing: 0) {
            List {
                if model.rows.isEmpty || o.errors.count > o.dataRows / 2 {
                    Section {
                        VStack(alignment: .leading, spacing: 6) {
                            Label(model.rows.isEmpty ? "Heç bir məhsul tanınmadı" : "Sətirlərin çoxu xətalıdır", systemImage: "exclamationmark.triangle.fill").font(.headline).foregroundColor(Theme.red)
                            ForEach(o.errorSummary.prefix(3), id: \.kind) { e in Text("• \(e.kind.rawValue): \(e.count) sətir").font(.subheadline) }
                            Text("Çox güman ki, sütunlar səhv seçilib. Ad, Barkod və Qiymət sütunlarını göstərin.").font(.footnote)
                            BigButton(title: "SÜTUNLARI SEÇ", icon: "tablecells") { columnSheet = true }
                        }
                    }
                }
                Section {
                    HStack { Image(systemName: "doc.text.fill").foregroundColor(Theme.green); Text(model.fileName).bold().lineLimit(1) }
                    Text("Başlıq: \(o.headerRowNumber.map { "\($0)-ci sətir" } ?? "yoxdur") • sütunlar: \(o.detection)").font(.caption).foregroundColor(.secondary)
                    Text("Ad → \(colTitle(o, o.mapping.name)), Barkod → \(colTitle(o, o.mapping.barcode)), Qiymət → \(colTitle(o, o.mapping.price))").font(.caption).foregroundColor(.secondary)
                    Button { columnSheet = true } label: { Label("Sütunları dəyiş", systemImage: "tablecells") }
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 3)) {
                        stat("Sətir", o.dataRows, .primary); stat("Yeni", model.newCount, Theme.green); stat("Yenilənən", model.updateCount, Theme.blue)
                        stat("Dəyişməyən", model.sameCount, .secondary); stat("Təkrar", o.duplicates.count, Theme.orange); stat("Xətalı", o.errors.count, Theme.red)
                    }
                }
                Section("Import rejimi") {
                    Picker("Rejim", selection: $replaceAll) {
                        Text("Yenilə (köhnələr qalır)").tag(false)
                        Text("Bütün bazanı əvəz et").tag(true)
                    }.pickerStyle(.segmented)
                    Text(replaceAll ? "Bazadakı \(model.existingTotal) məhsul silinir, yalnız bu fayldakılar qalır."
                                    : "Köhnə məhsullar silinmir. Yeni barkodlar əlavə olunur, mövcudların adı/qiyməti yenilənir.")
                        .font(.footnote).foregroundColor(.secondary)
                }
                Section {
                    Picker("", selection: $tab) {
                        Text("Məhsullar (\(model.rows.count))").tag(0)
                        Text("Xəta (\(o.errors.count))").tag(1)
                        Text("Təkrar (\(o.duplicates.count))").tag(2)
                    }.pickerStyle(.segmented)
                    if tab == 0 {
                        ForEach(model.rows.prefix(500)) { r in
                            HStack {
                                VStack(alignment: .leading) {
                                    Text(r.row.name).lineLimit(1)
                                    Text("\(r.row.barcode) • sətir \(r.row.rowNumber)").font(.caption.monospaced()).foregroundColor(.secondary)
                                    if r.status == .update, let old = r.oldPrice, old != r.row.price { Text("Köhnə qiymət: \(Fmt.price(old))").font(.caption).foregroundColor(Theme.blue) }
                                }
                                Spacer()
                                VStack(alignment: .trailing) {
                                    Text(Fmt.price(r.row.price)).bold().foregroundColor(Theme.green)
                                    switch r.status {
                                    case .new: Pill(text: "YENİ", color: Theme.green)
                                    case .update: Pill(text: "YENİLƏNİR", color: Theme.blue)
                                    case .same: Pill(text: "EYNİ", color: .secondary)
                                    }
                                }
                            }
                        }
                    } else if tab == 1 {
                        ForEach(o.errorSummary, id: \.kind) { e in Text("\(e.kind.rawValue): \(e.count)").foregroundColor(Theme.red).font(.subheadline.bold()) }
                        ForEach(o.errors.prefix(500), id: \.rowNumber) { e in
                            VStack(alignment: .leading) {
                                Text("Sətir \(e.rowNumber): \(e.message)").foregroundColor(Theme.red).font(.subheadline)
                                Text(e.preview).font(.caption).foregroundColor(.secondary).lineLimit(2)
                            }
                        }
                    } else {
                        ForEach(o.duplicates.prefix(500), id: \.barcode) { d in
                            VStack(alignment: .leading) {
                                Text(d.barcode).font(.subheadline.monospaced().bold())
                                Text("Sətirlər: \(d.rows.map(String.init).joined(separator: ", ")) → sonuncu götürülür (\(d.keptName))").font(.caption).foregroundColor(Theme.orange)
                            }
                        }
                    }
                }
            }
            VStack(spacing: 6) {
                BigButton(title: replaceAll ? "BAZANI ƏVƏZ ET (\(model.rows.count))" : "İMPORT ET (\(model.newCount) yeni, \(model.updateCount) yenilənən)",
                          icon: "checkmark.circle.fill", color: replaceAll ? Theme.red : Theme.green, disabled: model.rows.isEmpty) {
                    if replaceAll { confirmReplace = true } else { model.confirm(replaceAll: false, store: store, settings: settings) }
                }
                Button("Ləğv et") { model.reset() }
            }.padding(16).background(Theme.card)
        }
        .confirmationDialog("Bazadakı bütün məhsullar silinəcək və yalnız bu fayldakı \(model.rows.count) məhsul qalacaq. Əvvəlcə backup tövsiyə olunur.", isPresented: $confirmReplace, titleVisibility: .visible) {
            Button("Bazanı əvəz et", role: .destructive) { model.confirm(replaceAll: true, store: store, settings: settings) }
        }
        .onAppear { if model.rows.isEmpty { columnSheet = true } }
    }

    private func stat(_ label: String, _ value: Int, _ color: Color) -> some View {
        VStack { Text("\(value)").font(.title3.weight(.heavy)).foregroundColor(color); Text(label).font(.caption2).foregroundColor(.secondary) }
            .frame(maxWidth: .infinity).padding(.vertical, 8).background(color.opacity(0.1), in: RoundedRectangle(cornerRadius: 12))
    }

    private var done: some View {
        ScrollView {
            VStack(spacing: 16) {
                IconBubble(icon: "checkmark.circle.fill", color: Theme.green, size: 88).padding(.top, 24)
                Text("Import tamamlandı").font(.title2.bold())
                Text(model.fileName).foregroundColor(.secondary)
                if let r = model.result {
                    VStack(spacing: 0) {
                        InfoRow(label: "Əlavə edildi", value: "\(r.added)"); Divider()
                        InfoRow(label: "Yeniləndi", value: "\(r.updated)"); Divider()
                        InfoRow(label: "Dəyişməyən", value: "\(r.unchanged)"); Divider()
                        if model.replaced { InfoRow(label: "Silindi (köhnə)", value: "\(r.deleted)"); Divider() }
                        InfoRow(label: "Təkrar barkod", value: "\(model.outcome?.duplicates.count ?? 0)"); Divider()
                        InfoRow(label: "Xətalı sətir (atlandı)", value: "\(model.outcome?.errors.count ?? 0)")
                    }.padding(16).card()
                }
                BigButton(title: "MƏHSULLARA BAX", icon: "shippingbox.fill") { router.home(); router.go(.products) }
                BigButton(title: "YENİ FAYL İMPORT ET", icon: "doc.badge.plus", outlined: true) { model.reset() }
            }.padding(16)
        }
    }
}

func colTitle(_ o: ParseOutcome, _ col: Int, header: Int? = nil) -> String {
    if col < 0 { return "—" }
    let letter = ColumnMapping.colLetter(col)
    let h = header ?? o.headerRowNumber.map { $0 - 1 }
    let hdr = h.flatMap { hi in o.sampleRows.first { $0.index == hi }?.cell(col).text }
    let sample = o.sampleRows.first { $0.index != h && !$0.cell(col).text.isEmpty }?.cell(col).text
    let hint = (hdr?.isEmpty == false ? hdr : sample) ?? ""
    return hint.isEmpty ? letter : "\(letter): \(String(hint.prefix(22)))"
}

/// Sütunları əl ilə seçmək.
struct ColumnPickerSheet: View {
    let outcome: ParseOutcome
    let onApply: (ForcedMapping) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var name = 0
    @State private var barcode = 1
    @State private var price = 2
    @State private var code = -1
    @State private var category = -1
    @State private var header: Int? = nil
    @State private var loaded = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Faylın ilk sətirləri") {
                    ScrollView(.horizontal) {
                        HStack(alignment: .top, spacing: 6) {
                            ForEach(0..<max(outcome.columnCount, 1), id: \.self) { c in sampleColumn(c) }
                        }
                    }
                }
                Section("Sütunlar") {
                    picker("Məhsul adı *", $name, optional: false)
                    picker("Barkod *", $barcode, optional: false)
                    picker("Satış qiyməti *", $price, optional: false)
                    picker("Məhsul kodu", $code, optional: true)
                    picker("Kateqoriya", $category, optional: true)
                    Picker("Başlıq sətri", selection: $header) {
                        Text("Yoxdur").tag(Int?.none)
                        ForEach(outcome.sampleRows, id: \.index) { r in
                            Text("\(r.index + 1): \(r.cells.prefix(3).map { $0.text }.joined(separator: " | "))").tag(Int?.some(r.index))
                        }
                    }
                }
                if Set([name, barcode, price]).count < 3 {
                    Text("Ad, Barkod və Qiymət fərqli sütunlar olmalıdır").foregroundColor(Theme.red)
                }
            }
            .navigationTitle("Sütunları seçin").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Ləğv et") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Tətbiq et") {
                        onApply(ForcedMapping(mapping: ColumnMapping(name: name, barcode: barcode, price: price, code: code, category: category), headerRowIndex: header))
                        dismiss()
                    }.disabled(Set([name, barcode, price]).count < 3 || name < 0 || barcode < 0 || price < 0)
                }
            }
            .onAppear {
                guard !loaded else { return }
                loaded = true
                let m = outcome.mapping
                name = m.name; barcode = m.barcode; price = m.price; code = m.code; category = m.category
                header = outcome.headerRowNumber.map { $0 - 1 }
            }
        }
    }

    private func sampleColumn(_ c: Int) -> some View {
        let r = role(c)
        let bg: Color = r.isEmpty ? Color.clear : Theme.green.opacity(0.12)
        return VStack(alignment: .leading, spacing: 4) {
            Text(ColumnMapping.colLetter(c) + r).font(.caption.bold()).foregroundColor(Theme.green)
            ForEach(outcome.sampleRows, id: \.index) { row in sampleCell(row, c) }
        }
        .frame(width: 104, alignment: .leading)
        .padding(4)
        .background(bg, in: RoundedRectangle(cornerRadius: 6))
    }

    private func sampleCell(_ row: RawRow, _ c: Int) -> some View {
        let isHeader = row.index == header
        return Text(row.cell(c).text).font(.caption2).lineLimit(1).fontWeight(isHeader ? .bold : .regular)
    }

    private func role(_ c: Int) -> String {
        if c == name { return " · Ad" }
        if c == barcode { return " · Barkod" }
        if c == price { return " · Qiymət" }
        if c == code { return " · Kod" }
        if c == category { return " · Kat." }
        return ""
    }

    private func picker(_ title: String, _ sel: Binding<Int>, optional: Bool) -> some View {
        Picker(title, selection: sel) {
            if optional { Text("— yoxdur").tag(-1) }
            ForEach(0..<max(outcome.columnCount, 1), id: \.self) { c in Text(colTitle(outcome, c, header: header)).tag(c) }
        }
    }
}
