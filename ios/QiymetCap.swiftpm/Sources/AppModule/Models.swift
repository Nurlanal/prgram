import Foundation
import SwiftUI

struct Product: Identifiable, Hashable, Codable {
    var id: Int64 = 0
    var barcode: String
    var name: String
    var price: Double
    var code: String = ""
    var category: String = ""
    var updatedAt: Int64 = Fmt.nowMs()

    var searchText: String { TextNorm.fold([name, barcode, code, category].joined(separator: " ")) }
}

struct ScanRecord: Identifiable, Hashable, Codable {
    var id: Int64 = 0
    var barcode: String
    var name: String?
    var price: Double?
    var found: Bool
    var scannedAt: Int64 = Fmt.nowMs()
}

struct QueueItem: Identifiable, Hashable {
    var product: Product
    var copies: Int
    var addedAt: Int64
    var id: String { product.barcode }
}

enum ConnType: String, Codable, CaseIterable {
    case none = "NONE", ble = "BLE", wifi = "WIFI", airprint = "AIRPRINT"
    var title: String {
        switch self {
        case .none: return "Yoxdur"
        case .ble: return "Bluetooth (BLE)"
        case .wifi: return "Wi-Fi"
        case .airprint: return "AirPrint"
        }
    }
}

enum ProtocolType: String, Codable, CaseIterable {
    case escpos = "ESCPOS", tspl = "TSPL"
    var title: String { self == .escpos ? "ESC/POS (çek)" : "TSPL (etiket)" }
}

struct AppSettings: Codable, Equatable {
    var storeName = "Mağazam"
    var currency = "AZN"
    var labelSizeId = "40x30"
    var customWidthMm: Double = 40
    var customHeightMm: Double = 30
    var showStoreName = true
    var showBarcode = true
    var showBarcodeDigits = true
    var showCode = false
    var showDate = false
    var labelBarcodeFormat = "AUTO"
    var connectionType: ConnType = .none
    var bleId = ""
    var bleName = ""
    var wifiHost = ""
    var wifiPort = 9100
    var protocolType: ProtocolType = .escpos
    var dpi = 203
    var cutPaper = true
    var gapMm: Double = 2
    var darkness = 8
    var themeMode = "SYSTEM"
    var beep = true
    var vibrate = true
    var autoAddToQueue = true
    var importHasHeader = true
    var importAutoDetect = true
    var colName = 1
    var colBarcode = 2
    var colPrice = 3
    var colCode = 4
    var colCategory = 5
    var importFixLeadingZeros = true
    var lastImportAt: Int64 = 0
    var lastBackupAt: Int64 = 0
    var warningShown = false

    init() {}

    // Yeni sahələr əlavə ediləndə köhnə saxlanmış parametrlər itməsin
    init(from decoder: Decoder) throws {
        self.init()
        let c = try decoder.container(keyedBy: CodingKeys.self)
        func v<T: Decodable>(_ k: CodingKeys, _ d: T) -> T { (try? c.decodeIfPresent(T.self, forKey: k)) ?? d }
        storeName = v(.storeName, storeName); currency = v(.currency, currency)
        labelSizeId = v(.labelSizeId, labelSizeId); customWidthMm = v(.customWidthMm, customWidthMm); customHeightMm = v(.customHeightMm, customHeightMm)
        showStoreName = v(.showStoreName, showStoreName); showBarcode = v(.showBarcode, showBarcode)
        showBarcodeDigits = v(.showBarcodeDigits, showBarcodeDigits); showCode = v(.showCode, showCode); showDate = v(.showDate, showDate)
        labelBarcodeFormat = v(.labelBarcodeFormat, labelBarcodeFormat)
        connectionType = v(.connectionType, connectionType); bleId = v(.bleId, bleId); bleName = v(.bleName, bleName)
        wifiHost = v(.wifiHost, wifiHost); wifiPort = v(.wifiPort, wifiPort)
        protocolType = v(.protocolType, protocolType); dpi = v(.dpi, dpi); cutPaper = v(.cutPaper, cutPaper)
        gapMm = v(.gapMm, gapMm); darkness = v(.darkness, darkness)
        themeMode = v(.themeMode, themeMode); beep = v(.beep, beep); vibrate = v(.vibrate, vibrate)
        autoAddToQueue = v(.autoAddToQueue, autoAddToQueue)
        importHasHeader = v(.importHasHeader, importHasHeader); importAutoDetect = v(.importAutoDetect, importAutoDetect)
        colName = v(.colName, colName); colBarcode = v(.colBarcode, colBarcode); colPrice = v(.colPrice, colPrice)
        colCode = v(.colCode, colCode); colCategory = v(.colCategory, colCategory)
        importFixLeadingZeros = v(.importFixLeadingZeros, importFixLeadingZeros)
        lastImportAt = v(.lastImportAt, lastImportAt); lastBackupAt = v(.lastBackupAt, lastBackupAt)
        warningShown = v(.warningShown, warningShown)
    }
}

final class SettingsStore: ObservableObject {
    static let shared = SettingsStore()
    private let key = "qiymetcap_settings"

    @Published var s: AppSettings {
        didSet { if s != oldValue, let data = try? JSONEncoder().encode(s) { UserDefaults.standard.set(data, forKey: key) } }
    }

    private init() {
        if let data = UserDefaults.standard.data(forKey: key), let v = try? JSONDecoder().decode(AppSettings.self, from: data) {
            s = v
        } else {
            s = AppSettings()
        }
    }

    var colorScheme: ColorScheme? {
        switch s.themeMode {
        case "LIGHT": return .light
        case "DARK": return .dark
        default: return nil
        }
    }
}
