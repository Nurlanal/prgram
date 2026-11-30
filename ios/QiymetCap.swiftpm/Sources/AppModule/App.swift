import SwiftUI

enum Route: Hashable {
    case scan(ScanMode)
    case result(String)
    case products
    case edit(id: Int64?, barcode: String?)
    case history
    case queue
    case importer
    case settings
}

final class Router: ObservableObject {
    @Published var path: [Route] = []
    func go(_ r: Route) { path.append(r) }
    func back() { if !path.isEmpty { path.removeLast() } }
    func home() { path.removeAll() }
}

@main
struct QiymetCapApp: App {
    @StateObject private var settings = SettingsStore.shared
    @StateObject private var store = Store.shared
    @StateObject private var router = Router()

    var body: some Scene {
        WindowGroup {
            NavigationStack(path: $router.path) {
                HomeView()
                    .navigationDestination(for: Route.self) { route in destination(route) }
            }
            .environmentObject(settings)
            .environmentObject(store)
            .environmentObject(router)
            .preferredColorScheme(settings.colorScheme)
            .tint(Theme.green)
        }
    }

    @ViewBuilder
    private func destination(_ r: Route) -> some View {
        switch r {
        case .scan(let mode):
            ScannerView(mode: mode, onResult: { code in
                // Nəticə ekranı skanerin üstünə açılır; "Yeni skan" geri qaytarır
                router.go(.result(code))
            }, onAddNew: { code in router.go(.edit(id: nil, barcode: code)) })
        case .result(let code): ResultView(barcode: code)
        case .products: ProductsView()
        case .edit(let id, let barcode): EditProductView(productId: id, initialBarcode: barcode)
        case .history: HistoryView()
        case .queue: QueueView()
        case .importer: ImportView()
        case .settings: SettingsView()
        }
    }
}
