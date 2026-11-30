import SwiftUI

/// Çap siyahısı: skan edilən məhsullar, hər biri üçün etiket sayı, toplu çap.
struct QueueView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @EnvironmentObject var router: Router
    @State private var busy: String?
    @State private var toast: String?
    @State private var confirmClear = false
    @State private var askClearAfterPrint = false
    @State private var sizeSheet = false
    @State private var shareURL: URL?
    @State private var preview: Product?

    private var items: [(Product, Int)] { store.queue.map { ($0.product, $0.copies) } }

    var body: some View {
        VStack(spacing: 0) {
            if store.queue.isEmpty {
                Spacer()
                EmptyStateView(icon: "printer", title: "Çap siyahısı boşdur", subtitle: "Məhsulları skan edin — onlar avtomatik bu siyahıya əlavə olunacaq.")
                BigButton(title: "SKAN ET", icon: "barcode.viewfinder") { router.go(.scan(.queue)) }.padding(.horizontal, 32)
                Spacer()
            } else {
                ScrollView {
                    LazyVStack(spacing: 12) {
                        ForEach(store.queue) { item in card(item) }
                    }.padding(16)
                }
                bottomPanel
            }
        }
        .background(Theme.background)
        .navigationTitle("Qiymət çapı")
        .toolbar {
            ToolbarItem(placement: .principal) {
                VStack(spacing: 0) {
                    Text("Qiymət çapı").font(.headline)
                    Text("\(store.queue.count) məhsul • \(store.queueLabelCount) etiket").font(.caption).foregroundColor(.secondary)
                }
            }
            ToolbarItemGroup(placement: .navigationBarTrailing) {
                Button { router.go(.scan(.queue)) } label: { Image(systemName: "plus") }
                if !store.queue.isEmpty { Button { confirmClear = true } label: { Image(systemName: "trash") } }
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Çap siyahısı təmizlənsin? (Məhsullar bazadan silinmir.)", isPresented: $confirmClear, titleVisibility: .visible) {
            Button("Təmizlə", role: .destructive) { store.clearQueue() }
        }
        .alert("Çap edildi. Siyahı təmizlənsin?", isPresented: $askClearAfterPrint) {
            Button("Təmizlə", role: .destructive) { store.clearQueue() }
            Button("Saxla", role: .cancel) {}
        }
        .sheet(isPresented: $sizeSheet) { LabelSizeSheet() }
        .sheet(item: $shareURL) { url in ShareSheet(items: [url]) }
        .sheet(item: $preview) { p in LabelPreviewSheet(product: p) }
        .busy(busy)
        .toast($toast)
    }

    private func card(_ item: QueueItem) -> some View {
        let p = item.product
        return VStack(alignment: .leading, spacing: 4) {
            Text(p.name).font(.headline).lineLimit(2)
            Text(p.barcode).font(.subheadline).foregroundColor(.secondary)
            HStack(alignment: .center, spacing: 12) {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(alignment: .lastTextBaseline, spacing: 6) {
                        Text(Fmt.price(p.price)).font(.system(size: 30, weight: .heavy)).foregroundColor(Theme.green)
                        Text(settings.s.currency).font(.headline).foregroundColor(Theme.green)
                    }
                    BarcodeImage(code: p.barcode)
                }
                VStack(spacing: 4) {
                    Text("etiket").font(.footnote).foregroundColor(.secondary)
                    HStack(spacing: 6) {
                        stepButton(item.copies <= 1 ? "trash" : "minus") { store.setQueueCopies(p.barcode, item.copies - 1) }
                        Text("\(item.copies)").font(.title2.bold()).frame(minWidth: 36)
                        stepButton("plus") { store.setQueueCopies(p.barcode, item.copies + 1) }
                    }
                }
            }
        }
        .padding(16).frame(maxWidth: .infinity, alignment: .leading).card()
        .onTapGesture { preview = p }
    }

    private func stepButton(_ icon: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: icon).font(.headline).foregroundColor(Theme.greenDark)
                .frame(width: 46, height: 46).background(Theme.green.opacity(0.18), in: Circle())
        }.buttonStyle(.plain)
    }

    private var bottomPanel: some View {
        VStack(spacing: 10) {
            panelRow("ruler", "Etiket: \(LabelSpec.from(settings.s).title)", "Dəyiş") { sizeSheet = true }
            panelRow("antenna.radiowaves.left.and.right", "Printer: \(PrinterManager.statusText(settings.s))", "Ayarla") { router.go(.settings) }
            if PrinterManager.isConfigured(settings.s) {
                BigButton(title: "ÇAP ET (\(store.queueLabelCount) etiket)", icon: "printer.fill") {
                    runPrint(items, settings: settings.s, busy: $busy, toast: $toast) {
                        if settings.s.connectionType != .airprint { askClearAfterPrint = true }
                    }
                }
            } else {
                BigButton(title: "PRINTER SEÇ", icon: "printer.fill") { router.go(.settings) }
            }
            HStack(spacing: 10) {
                Button {
                    do { try PrinterManager.airPrint(items, settings.s) } catch { toast = error.localizedDescription }
                } label: { Label("AirPrint", systemImage: "printer").frame(maxWidth: .infinity).frame(height: 46) }
                Button {
                    do { shareURL = try LabelPdf.create(items, settings.s) } catch { toast = "PDF yaradılmadı: \(error.localizedDescription)" }
                } label: { Label("PDF", systemImage: "square.and.arrow.up").frame(maxWidth: .infinity).frame(height: 46) }
            }
            .buttonStyle(.bordered).tint(Theme.green)
        }
        .padding(16)
        .background(Color(.tertiarySystemBackground).shadow(.drop(color: .black.opacity(0.1), radius: 8)), in: UnevenRoundedCorners(radius: 24, top: true))
    }

    private func panelRow(_ icon: String, _ text: String, _ action: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) {
            HStack(spacing: 12) {
                Image(systemName: icon).foregroundColor(.secondary).frame(width: 24)
                Text(text).foregroundColor(.primary).lineLimit(1)
                Spacer()
                Text(action).bold().foregroundColor(Theme.green)
            }
        }
    }
}

extension URL: Identifiable { public var id: String { absoluteString } }

struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: items, applicationActivities: nil) }
    func updateUIViewController(_ vc: UIActivityViewController, context: Context) {}
}

struct LabelSizeSheet: View {
    @EnvironmentObject var settings: SettingsStore
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                Picker("Ölçü", selection: $settings.s.labelSizeId) {
                    ForEach(LabelSpec.presets, id: \.id) { Text($0.title).tag($0.id) }
                    Text("Xüsusi ölçü").tag("custom")
                }.pickerStyle(.inline)
                if settings.s.labelSizeId == "custom" {
                    Stepper("En: \(Int(settings.s.customWidthMm)) mm", value: $settings.s.customWidthMm, in: 15...120, step: 1)
                    Stepper("Hündürlük: \(Int(settings.s.customHeightMm)) mm", value: $settings.s.customHeightMm, in: 10...200, step: 1)
                }
            }
            .navigationTitle("Etiket ölçüsü").navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Hazır") { dismiss() } }
        }
        .presentationDetents([.medium, .large])
    }
}
