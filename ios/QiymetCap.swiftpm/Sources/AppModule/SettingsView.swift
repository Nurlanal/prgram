import SwiftUI
import UniformTypeIdentifiers

// MARK: - Backup (Android versiyası ilə eyni JSON formatı)

struct BackupFile: Codable {
    struct P: Codable { var barcode: String; var name: String; var price: Double; var code: String?; var category: String?; var updatedAt: Int64? }
    struct H: Codable { var barcode: String; var name: String?; var price: Double?; var found: Bool?; var scannedAt: Int64? }
    struct S: Codable { var storeName: String?; var currency: String? }
    var app: String
    var version: Int?
    var createdAt: Int64?
    var settings: S?
    var products: [P]
    var history: [H]?
}

struct XlsxDocument: FileDocument {
    static let xlsxType = UTType(filenameExtension: "xlsx") ?? .data
    static var readableContentTypes: [UTType] { [xlsxType] }
    var data: Data
    init(data: Data) { self.data = data }
    init(configuration: ReadConfiguration) throws { data = configuration.file.regularFileContents ?? Data() }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper { FileWrapper(regularFileWithContents: data) }
}

struct BackupDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    var data: Data
    init(data: Data) { self.data = data }
    init(configuration: ReadConfiguration) throws { data = configuration.file.regularFileContents ?? Data() }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper { FileWrapper(regularFileWithContents: data) }
}

enum Backup {
    static func make(_ store: Store, _ s: AppSettings) throws -> Data {
        let b = BackupFile(
            app: "QiymetCap", version: 1, createdAt: Fmt.nowMs(),
            settings: .init(storeName: s.storeName, currency: s.currency),
            products: store.allProducts().map { .init(barcode: $0.barcode, name: $0.name, price: $0.price, code: $0.code, category: $0.category, updatedAt: $0.updatedAt) },
            history: store.allHistory().map { .init(barcode: $0.barcode, name: $0.name, price: $0.price, found: $0.found, scannedAt: $0.scannedAt) })
        let enc = JSONEncoder()
        enc.outputFormatting = [.prettyPrinted]
        return try enc.encode(b)
    }

    static func read(_ url: URL) throws -> BackupFile {
        let access = url.startAccessingSecurityScopedResource()
        defer { if access { url.stopAccessingSecurityScopedResource() } }
        let b = try JSONDecoder().decode(BackupFile.self, from: Data(contentsOf: url))
        guard b.app == "QiymetCap" else { throw ImportError("Bu fayl Qiymət Çap backup faylı deyil") }
        return b
    }

    static func restore(_ b: BackupFile, store: Store, settings: SettingsStore) throws {
        let products = b.products.filter { !$0.barcode.isEmpty && !$0.name.isEmpty }.map {
            Product(barcode: $0.barcode, name: $0.name, price: $0.price, code: $0.code ?? "", category: $0.category ?? "", updatedAt: $0.updatedAt ?? Fmt.nowMs())
        }
        let history = (b.history ?? []).map {
            ScanRecord(barcode: $0.barcode, name: $0.name, price: $0.price, found: $0.found ?? false, scannedAt: $0.scannedAt ?? 0)
        }
        try store.restore(products: products, history: history)
        if let n = b.settings?.storeName { settings.s.storeName = n }
        if let c = b.settings?.currency { settings.s.currency = c }
    }
}

// MARK: - Parametrlər

struct SettingsView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @ObservedObject private var ble = BLEPrinters.shared
    @State private var bleSheet = false
    @State private var exporting = false
    @State private var exportDoc = BackupDocument(data: Data())
    @State private var importing = false
    @State private var exportingXlsx = false
    @State private var xlsxDoc = XlsxDocument(data: Data())
    @State private var pendingRestore: BackupFile?
    @State private var confirmDeleteAll = false
    @State private var confirmHistory = false
    @State private var toast: String?
    @State private var busy: String?

    var body: some View {
        Form {
            Section("Mağaza") {
                TextField("Mağaza adı (etiketdə çap olunur)", text: $settings.s.storeName)
                TextField("Valyuta", text: $settings.s.currency)
            }
            Section("Görünüş və skaner") {
                Picker("Mövzu", selection: $settings.s.themeMode) {
                    Text("Sistem").tag("SYSTEM"); Text("Açıq (ağ)").tag("LIGHT"); Text("Tünd").tag("DARK")
                }.pickerStyle(.segmented)
                Toggle("Skan zamanı səs siqnalı", isOn: $settings.s.beep)
                Toggle("Skan zamanı vibrasiya", isOn: $settings.s.vibrate)
                Toggle("Skan edilən məhsulu çap siyahısına əlavə et", isOn: $settings.s.autoAddToQueue)
            }
            Section("Etiket ölçüsü və formatı") {
                Picker("Ölçü", selection: $settings.s.labelSizeId) {
                    ForEach(LabelSpec.presets, id: \.id) { Text($0.title).tag($0.id) }
                    Text("Xüsusi ölçü").tag("custom")
                }
                if settings.s.labelSizeId == "custom" {
                    Stepper("En: \(Int(settings.s.customWidthMm)) mm", value: $settings.s.customWidthMm, in: 15...120)
                    Stepper("Hündürlük: \(Int(settings.s.customHeightMm)) mm", value: $settings.s.customHeightMm, in: 10...200)
                }
                Toggle("Mağaza adı", isOn: $settings.s.showStoreName)
                Toggle("Barkod (xətlər)", isOn: $settings.s.showBarcode)
                Toggle("Barkodun rəqəmləri", isOn: $settings.s.showBarcodeDigits)
                Toggle("Məhsul kodu", isOn: $settings.s.showCode)
                Toggle("Çap tarixi", isOn: $settings.s.showDate)
                Picker("Barkod formatı", selection: $settings.s.labelBarcodeFormat) {
                    Text("Avtomatik").tag("AUTO"); Text("Code 128").tag("CODE128")
                }
            }
            Section {
                Picker("Bağlantı", selection: $settings.s.connectionType) {
                    ForEach(ConnType.allCases, id: \.self) { Text($0.title).tag($0) }
                }
                switch settings.s.connectionType {
                case .ble:
                    HStack {
                        Text(settings.s.bleId.isEmpty ? "Printer seçilməyib" : "Seçilib: \(settings.s.bleName)")
                            .foregroundColor(settings.s.bleId.isEmpty ? Theme.red : Theme.green)
                        Spacer()
                        Button("Axtar") { ble.startScan(); bleSheet = true }
                    }
                    Text("iPhone yalnız BLE (Bluetooth 4.0+) printerlərlə işləyir. Klassik Bluetooth (SPP) printerlər iOS-da işləmir.").font(.footnote).foregroundColor(.secondary)
                case .wifi:
                    TextField("Printerin IP ünvanı (məs: 192.168.1.100)", text: $settings.s.wifiHost).keyboardType(.numbersAndPunctuation).autocorrectionDisabled()
                    Stepper("Port: \(settings.s.wifiPort)", value: $settings.s.wifiPort, in: 1...65535)
                    Text("Telefon və printer eyni Wi-Fi şəbəkəsində olmalıdır (RAW port adətən 9100).").font(.footnote).foregroundColor(.secondary)
                case .airprint:
                    Text("AirPrint dəstəkləyən printerlərə PDF kimi çap olunur.").font(.footnote).foregroundColor(.secondary)
                case .none:
                    Text("Printer olmadan da qiymət axtarışı tam işləyir.").font(.footnote).foregroundColor(.secondary)
                }
                if settings.s.connectionType == .ble || settings.s.connectionType == .wifi {
                    Picker("Printer dili", selection: $settings.s.protocolType) {
                        ForEach(ProtocolType.allCases, id: \.self) { Text($0.title).tag($0) }
                    }
                    Picker("DPI", selection: $settings.s.dpi) { Text("203 dpi").tag(203); Text("300 dpi").tag(300) }
                    if settings.s.protocolType == .escpos {
                        Toggle("Çapdan sonra kağızı kəs (çek)", isOn: $settings.s.cutPaper)
                    } else {
                        Stepper("Etiketlər arası boşluq: \(Int(settings.s.gapMm)) mm", value: $settings.s.gapMm, in: 0...10)
                        Stepper("Tündlük: \(settings.s.darkness)", value: $settings.s.darkness, in: 0...15)
                    }
                }
                if settings.s.connectionType != .none {
                    Button {
                        runPrint([(Product(barcode: "4760012345678", name: "Test məhsul 1L", price: 2.5, code: "T-01"), 1)],
                                 settings: settings.s, busy: $busy, toast: $toast)
                    } label: { Label("Test çapı", systemImage: "printer") }
                }
            } header: { Text("Printer") } footer: {
                Text("58/80 mm çek printerləri adətən ESC/POS, 40×30 etiket printerləri (Xprinter, TSC, Gprinter) adətən TSPL istifadə edir.")
            }
            Section("Excel import") {
                Toggle("Sütunları avtomatik tanı", isOn: $settings.s.importAutoDetect)
                Toggle("İlk sətir başlıqdır", isOn: $settings.s.importHasHeader)
                Toggle("Barkodun itmiş öndəki sıfırını bərpa et", isOn: $settings.s.importFixLeadingZeros)
                Stepper("Ad sütunu: \(ColumnMapping.colLetter(settings.s.colName - 1))", value: $settings.s.colName, in: 1...40)
                Stepper("Barkod sütunu: \(ColumnMapping.colLetter(settings.s.colBarcode - 1))", value: $settings.s.colBarcode, in: 1...40)
                Stepper("Qiymət sütunu: \(ColumnMapping.colLetter(settings.s.colPrice - 1))", value: $settings.s.colPrice, in: 1...40)
            }
            Section {
                Label("Proqram silinərsə, bütün məhsul bazası telefondan silinəcək. Mütəmadi backup yaradın və faylı başqa yerdə saxlayın.", systemImage: "exclamationmark.triangle.fill")
                    .font(.footnote).foregroundColor(Theme.orange)
                Text("Son backup: \(settings.s.lastBackupAt > 0 ? Fmt.dateTime(settings.s.lastBackupAt) : "heç vaxt")").font(.footnote)
                Button {
                    do { exportDoc = BackupDocument(data: try Backup.make(store, settings.s)); exporting = true }
                    catch { toast = "Backup alınmadı: \(error.localizedDescription)" }
                } label: { Label("Backup yarat", systemImage: "externaldrive.badge.plus") }
                Button { importing = true } label: { Label("Backup-dan bərpa et", systemImage: "arrow.counterclockwise") }
                Button {
                    xlsxDoc = XlsxDocument(data: XlsxWriter.products(store.allProducts())); exportingXlsx = true
                } label: { Label("Məhsulları Excel-ə export et (.xlsx)", systemImage: "tablecells") }
                .fileExporter(isPresented: $exportingXlsx, document: xlsxDoc, contentType: XlsxDocument.xlsxType, defaultFilename: "QiymetCap_mehsullar_\(Fmt.fileStamp()).xlsx") { r in
                    if case .success = r { toast = "Excel faylı saxlanıldı ✓ (\(store.productCount) məhsul)" }
                }
                Button { confirmHistory = true } label: { Label("Skan tarixçəsini təmizlə", systemImage: "clock.badge.xmark") }
                Button(role: .destructive) { confirmDeleteAll = true } label: { Label("Bütün məhsulları sil", systemImage: "trash") }
            } header: { Text("Məlumatlar və backup") } footer: {
                Text("Backup faylı Android versiyası ilə uyğundur.")
            }
            Section("Haqqında") {
                Text("Qiymət Çap (iOS) v1.0").bold()
                Text("Tam offline işləyir. Məhsullar yalnız bu telefonun lokal SQLite bazasında saxlanılır, heç bir serverə göndərilmir. Kamera yalnız barkod skan etmək üçün istifadə olunur.")
                    .font(.footnote).foregroundColor(.secondary)
            }
        }
        .navigationTitle("Parametrlər")
        .sheet(isPresented: $bleSheet, onDismiss: { ble.stopScan() }) { blePicker }
        .fileExporter(isPresented: $exporting, document: exportDoc, contentType: .json, defaultFilename: "QiymetCap_backup_\(Fmt.fileStamp()).json") { r in
            if case .success = r { settings.s.lastBackupAt = Fmt.nowMs(); toast = "Backup saxlanıldı ✓ (\(store.productCount) məhsul)" }
        }
        .fileImporter(isPresented: $importing, allowedContentTypes: [.json, .data]) { r in
            if case .success(let url) = r {
                do { pendingRestore = try Backup.read(url) } catch { toast = "Backup faylı oxunmadı: \(error.localizedDescription)" }
            }
        }
        .confirmationDialog("Faylda \(pendingRestore?.products.count ?? 0) məhsul var. Hazırkı bütün məhsullar ƏVƏZ ediləcək.",
                            isPresented: Binding(get: { pendingRestore != nil }, set: { if !$0 { pendingRestore = nil } }), titleVisibility: .visible) {
            Button("Bərpa et", role: .destructive) {
                if let b = pendingRestore {
                    do { try Backup.restore(b, store: store, settings: settings); toast = "Bərpa edildi ✓ (\(b.products.count) məhsul)" }
                    catch { toast = "Bərpa alınmadı: \(error.localizedDescription)" }
                }
                pendingRestore = nil
            }
        }
        .confirmationDialog("Bütün məhsullar silinsin? Bu geri qaytarılmır!", isPresented: $confirmDeleteAll, titleVisibility: .visible) {
            Button("Hamısını sil", role: .destructive) { store.deleteAllProducts(); toast = "Bütün məhsullar silindi" }
        }
        .confirmationDialog("Skan tarixçəsi silinsin?", isPresented: $confirmHistory, titleVisibility: .visible) {
            Button("Təmizlə", role: .destructive) { store.clearHistory() }
        }
        .busy(busy)
        .toast($toast)
    }

    private var blePicker: some View {
        NavigationStack {
            List {
                if !ble.stateText.isEmpty { Text(ble.stateText).foregroundColor(Theme.red) }
                if ble.scanning { HStack { ProgressView(); Text("Axtarılır… printeri yandırın") } }
                ForEach(ble.found) { d in
                    Button {
                        settings.s.bleId = d.id.uuidString
                        settings.s.bleName = d.name
                        bleSheet = false
                    } label: {
                        HStack {
                            Image(systemName: "printer.fill").foregroundColor(Theme.green)
                            VStack(alignment: .leading) {
                                Text(d.name).bold().foregroundColor(.primary)
                                Text("Siqnal: \(d.rssi) dBm").font(.caption).foregroundColor(.secondary)
                            }
                            Spacer()
                            if settings.s.bleId == d.id.uuidString { Image(systemName: "checkmark").foregroundColor(Theme.green) }
                        }
                    }
                }
                if !ble.scanning && ble.found.isEmpty { Text("Printer tapılmadı. Printerin yanılı olduğunu və BLE dəstəklədiyini yoxlayın.").foregroundColor(.secondary) }
            }
            .navigationTitle("BLE printerlər").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Bağla") { bleSheet = false } }
                ToolbarItem(placement: .confirmationAction) { Button("Yenidən axtar") { ble.startScan() }.disabled(ble.scanning) }
            }
        }
    }
}
