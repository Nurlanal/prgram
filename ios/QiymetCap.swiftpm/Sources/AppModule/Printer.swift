import Foundation
import UIKit
import CoreBluetooth
import Network

struct PrinterError: LocalizedError {
    let message: String
    init(_ m: String) { message = m }
    var errorDescription: String? { message }
}

// MARK: - Bluetooth LE

/// iPhone klassik Bluetooth (SPP) printerləri dəstəkləmir — yalnız BLE (Bluetooth 4.0+) termal printerlər.
/// Bütün CoreBluetooth callback-ləri əsas növbədə (main queue) işləyir.
final class BLEPrinters: NSObject, ObservableObject {
    static let shared = BLEPrinters()

    struct Found: Identifiable, Hashable { let id: UUID; let name: String; let rssi: Int }

    @Published private(set) var found: [Found] = []
    @Published private(set) var scanning = false
    @Published private(set) var powered = false

    private var central: CBCentralManager!
    private var peripherals: [UUID: CBPeripheral] = [:]
    private var readyWaiters: [CheckedContinuation<Void, Never>] = []

    private var connectCont: CheckedContinuation<Void, Error>?
    private var discoverCont: CheckedContinuation<CBCharacteristic, Error>?
    private var writeCont: CheckedContinuation<Void, Error>?
    private var pendingServices = 0
    private var bestChar: CBCharacteristic?
    private var opToken = 0

    override init() {
        super.init()
        central = CBCentralManager(delegate: self, queue: .main)
    }

    @MainActor
    private func waitPowered() async {
        let st = central.state
        if st == .poweredOn || st == .unsupported || st == .unauthorized || st == .poweredOff { return }
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in readyWaiters.append(c) }
    }

    @MainActor
    func startScan() {
        Task { @MainActor in
            await waitPowered()
            guard central.state == .poweredOn else { return }
            found = []
            scanning = true
            central.scanForPeripherals(withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: false])
            try? await Task.sleep(nanoseconds: 12_000_000_000)
            stopScan()
        }
    }

    @MainActor
    func stopScan() {
        if central.state == .poweredOn { central.stopScan() }
        scanning = false
    }

    var stateText: String {
        switch central.state {
        case .poweredOff: return "Bluetooth söndürülüb"
        case .unauthorized: return "Bluetooth icazəsi verilməyib (Parametrlər → QiymetCap)"
        case .unsupported: return "Bu cihaz BLE dəstəkləmir"
        default: return ""
        }
    }

    /// [seconds] sonra hələ də gözlənilən əməliyyat varsa onu xəta ilə bitirir.
    @MainActor
    private func armTimeout(_ seconds: Double) {
        opToken += 1
        let token = opToken
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { [weak self] in
            guard let self, self.opToken == token else { return }
            self.failAll(PrinterError("Printer cavab vermir (vaxt bitdi)"))
        }
    }

    /// Məlumatı printerə göndərir: qoşulur, yazıla bilən xarakteristikanı tapır, hissə-hissə yazır.
    @MainActor
    func send(_ data: Data, to id: UUID) async throws {
        await waitPowered()
        guard central.state == .poweredOn else { throw PrinterError(stateText.isEmpty ? "Bluetooth hazır deyil" : stateText) }
        guard let p = peripherals[id] ?? central.retrievePeripherals(withIdentifiers: [id]).first else {
            throw PrinterError("Printer tapılmadı. Parametrlərdə yenidən axtarın.")
        }
        peripherals[id] = p
        p.delegate = self
        stopScan()
        defer {
            opToken += 1
            central.cancelPeripheralConnection(p)
        }

        try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
            connectCont = c
            armTimeout(12)
            central.connect(p, options: nil)
        }
        let ch: CBCharacteristic = try await withCheckedThrowingContinuation { (c: CheckedContinuation<CBCharacteristic, Error>) in
            discoverCont = c
            bestChar = nil
            armTimeout(12)
            p.discoverServices(nil)
        }
        opToken += 1
        let withoutResponse = ch.properties.contains(.writeWithoutResponse)
        let type: CBCharacteristicWriteType = withoutResponse ? .withoutResponse : .withResponse
        let chunk = max(20, min(p.maximumWriteValueLength(for: type), 180))
        var off = 0
        while off < data.count {
            let end = min(off + chunk, data.count)
            let part = data.subdata(in: off..<end)
            if withoutResponse {
                p.writeValue(part, for: ch, type: .withoutResponse)
                try await Task.sleep(nanoseconds: 12_000_000)
            } else {
                try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
                    writeCont = c
                    armTimeout(8)
                    p.writeValue(part, for: ch, type: .withResponse)
                }
                opToken += 1
            }
            off = end
        }
        // Printer buferi boşalana qədər gözlə
        try await Task.sleep(nanoseconds: UInt64(min(6_000, 500 + data.count / 30)) * 1_000_000)
    }

    private func failAll(_ e: Error) {
        connectCont?.resume(throwing: e); connectCont = nil
        discoverCont?.resume(throwing: e); discoverCont = nil
        writeCont?.resume(throwing: e); writeCont = nil
    }
}

extension BLEPrinters: CBCentralManagerDelegate, CBPeripheralDelegate {
    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        powered = central.state == .poweredOn
        if central.state != .unknown && central.state != .resetting {
            let w = readyWaiters
            readyWaiters = []
            w.forEach { $0.resume() }
        }
    }

    func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
        let name = peripheral.name ?? (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? ""
        guard !name.isEmpty else { return }
        peripherals[peripheral.identifier] = peripheral
        if !found.contains(where: { $0.id == peripheral.identifier }) {
            found.append(Found(id: peripheral.identifier, name: name, rssi: RSSI.intValue))
            found.sort { $0.rssi > $1.rssi }
        }
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        connectCont?.resume(); connectCont = nil
    }

    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
        failAll(PrinterError("Bluetooth printerə qoşulmaq olmadı"))
    }

    func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
        if error != nil { failAll(PrinterError("Printerlə əlaqə kəsildi")) }
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
        let services = peripheral.services ?? []
        if services.isEmpty { failAll(PrinterError("Printerdə xidmət tapılmadı")); return }
        pendingServices = services.count
        services.forEach { peripheral.discoverCharacteristics(nil, for: $0) }
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        for c in service.characteristics ?? [] {
            if c.properties.contains(.writeWithoutResponse) && !(bestChar?.properties.contains(.writeWithoutResponse) ?? false) {
                bestChar = c
            } else if c.properties.contains(.write) && bestChar == nil {
                bestChar = c
            }
        }
        pendingServices -= 1
        if pendingServices <= 0 {
            if let c = bestChar { discoverCont?.resume(returning: c) }
            else { discoverCont?.resume(throwing: PrinterError("Printerdə yazıla bilən kanal tapılmadı (BLE printer deyil?)")) }
            discoverCont = nil
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didWriteValueFor characteristic: CBCharacteristic, error: Error?) {
        if let error { writeCont?.resume(throwing: error) } else { writeCont?.resume() }
        writeCont = nil
    }
}

// MARK: - Wi-Fi (RAW TCP 9100)

enum WifiPrinter {
    static func send(_ data: Data, host: String, port: Int) async throws {
        guard !host.trimmingCharacters(in: .whitespaces).isEmpty, let p = NWEndpoint.Port(rawValue: UInt16(clamping: port)) else {
            throw PrinterError("Printerin IP ünvanı daxil edilməyib")
        }
        let conn = NWConnection(host: NWEndpoint.Host(host.trimmingCharacters(in: .whitespaces)), port: p, using: .tcp)
        defer { conn.cancel() }
        let once = OnceFlag()
        try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
            conn.stateUpdateHandler = { st in
                switch st {
                case .ready: if once.fire() { c.resume() }
                case .failed, .waiting:
                    if once.fire() { c.resume(throwing: PrinterError("Wi-Fi printerə qoşulmaq olmadı (\(host):\(port)). Telefon və printer eyni şəbəkədə olmalıdır.")) }
                default: break
                }
            }
            conn.start(queue: .global())
            DispatchQueue.global().asyncAfter(deadline: .now() + 6) {
                if once.fire() { c.resume(throwing: PrinterError("Wi-Fi printer cavab vermir (\(host):\(port))")) }
            }
        }
        try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
            conn.send(content: data, completion: .contentProcessed { err in
                if let err { c.resume(throwing: err) } else { c.resume() }
            })
        }
        try await Task.sleep(nanoseconds: 500_000_000)
    }
}

private final class OnceFlag: @unchecked Sendable {
    private var done = false
    private let lock = NSLock()
    func fire() -> Bool {
        lock.lock(); defer { lock.unlock() }
        if done { return false }
        done = true
        return true
    }
}

// MARK: - Printer meneceri

@MainActor
enum PrinterManager {
    static func statusText(_ s: AppSettings) -> String {
        switch s.connectionType {
        case .ble: return s.bleId.isEmpty ? "Bluetooth seçilməyib" : "Bluetooth: \(s.bleName)"
        case .wifi: return s.wifiHost.isEmpty ? "Wi-Fi IP yoxdur" : "Wi-Fi: \(s.wifiHost)"
        case .airprint: return "AirPrint"
        case .none: return "seçilməyib"
        }
    }

    static func isConfigured(_ s: AppSettings) -> Bool {
        switch s.connectionType {
        case .ble: return !s.bleId.isEmpty
        case .wifi: return !s.wifiHost.isEmpty
        case .airprint: return true
        case .none: return false
        }
    }

    /// Etiketləri seçilmiş printerə göndərir. Uğurlu olarsa mesaj qaytarır, əks halda xəta atır.
    static func print(_ items: [(Product, Int)], _ s: AppSettings) async throws -> String {
        let total = items.reduce(0) { $0 + $1.1 }
        guard total > 0 else { throw PrinterError("Çap ediləcək etiket yoxdur") }
        if s.connectionType == .airprint {
            try airPrint(items, s)
            return "AirPrint pəncərəsi açıldı"
        }
        let spec = LabelSpec.from(s)
        let lang: PrinterLanguage = s.protocolType == .tspl ? Tspl() : EscPos()
        var data = Data()
        for (p, n) in items where n > 0 {
            data.append(lang.encode(LabelRenderer.render(p, s, spec: spec), spec: spec, copies: n, s: s))
        }
        switch s.connectionType {
        case .ble:
            guard let id = UUID(uuidString: s.bleId) else { throw PrinterError("Bluetooth printer seçilməyib") }
            try await BLEPrinters.shared.send(data, to: id)
        case .wifi:
            try await WifiPrinter.send(data, host: s.wifiHost, port: s.wifiPort)
        default:
            throw PrinterError("Printer seçilməyib. Parametrlərdən printer seçin.")
        }
        return total > 1 ? "\(total) etiket çap edildi ✓" : "Çap edildi ✓"
    }

    static func airPrint(_ items: [(Product, Int)], _ s: AppSettings) throws {
        let url = try LabelPdf.create(items, s)
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .grayscale
        info.jobName = "Qiymət etiketləri"
        let pc = UIPrintInteractionController.shared
        pc.printInfo = info
        pc.printingItem = url
        pc.present(animated: true, completionHandler: nil)
    }
}
