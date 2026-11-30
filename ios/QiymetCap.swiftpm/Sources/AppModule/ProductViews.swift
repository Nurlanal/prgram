import SwiftUI

/// Çap əməliyyatı (bütün ekranlar üçün ortaq).
@MainActor
func runPrint(_ items: [(Product, Int)], settings: AppSettings, busy: Binding<String?>, toast: Binding<String?>, onSuccess: (() -> Void)? = nil) {
    guard PrinterManager.isConfigured(settings) else {
        toast.wrappedValue = "Printer seçilməyib. Parametrlərdə printeri qurun."
        return
    }
    let total = items.reduce(0) { $0 + $1.1 }
    busy.wrappedValue = total > 1 ? "\(total) etiket çap edilir…" : "Çap edilir…"
    Task { @MainActor in
        do {
            let msg = try await PrinterManager.print(items, settings)
            busy.wrappedValue = nil
            toast.wrappedValue = msg
            onSuccess?()
        } catch {
            busy.wrappedValue = nil
            toast.wrappedValue = error.localizedDescription
        }
    }
}

// MARK: - Nəticə

struct ResultView: View {
    let barcode: String
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @EnvironmentObject var router: Router
    @State private var product: Product?
    @State private var loaded = false
    @State private var showForm = false
    @State private var form = ProductForm()
    @State private var busy: String?
    @State private var toast: String?
    @State private var preview = false

    var body: some View {
        ScrollView {
            VStack(spacing: 14) {
                if let p = product { found(p) } else if loaded { notFound }
            }.padding(16)
        }
        .background(Theme.background)
        .navigationTitle(product != nil ? "Məhsul tapıldı" : (loaded ? "Məhsul tapılmadı" : ""))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if let p = product {
                Button { router.go(.edit(id: p.id, barcode: nil)) } label: { Image(systemName: "pencil") }
            }
        }
        .onAppear {
            product = store.lookup(barcode)
            loaded = true
            if form.barcode.isEmpty { form.barcode = barcode }
        }
        .onChange(of: store.revision) { _ in if let p = product { product = store.product(id: p.id) } }
        .busy(busy)
        .toast($toast)
        .sheet(isPresented: $preview) { if let p = product { LabelPreviewSheet(product: p) } }
    }

    private func found(_ p: Product) -> some View {
        VStack(spacing: 14) {
            VStack(spacing: 14) {
                Label("MƏHSUL TAPILDI", systemImage: "checkmark.circle.fill").font(.subheadline.weight(.heavy)).foregroundColor(Theme.green)
                Text(p.name.uppercased()).font(.title2.weight(.heavy)).multilineTextAlignment(.center)
                if !p.category.isEmpty { Pill(text: p.category, color: Theme.blue) }
                HStack(alignment: .lastTextBaseline, spacing: 8) {
                    Text(Fmt.price(p.price)).font(.system(size: Fmt.price(p.price).count > 7 ? 56 : 76, weight: .heavy)).foregroundColor(Theme.green)
                        .minimumScaleFactor(0.5).lineLimit(1)
                    Text(settings.s.currency).font(.system(size: 28, weight: .bold)).foregroundColor(Theme.green)
                }
                Text(p.barcode).font(.system(size: 20, design: .monospaced)).tracking(2)
            }
            .padding(.vertical, 24).padding(.horizontal, 16).frame(maxWidth: .infinity).card()

            VStack(spacing: 0) {
                InfoRow(label: "Barkod", value: p.barcode); Divider()
                InfoRow(label: "Məhsul kodu", value: p.code); Divider()
                InfoRow(label: "Kateqoriya", value: p.category); Divider()
                InfoRow(label: "Yenilənib", value: Fmt.dateTime(p.updatedAt))
            }.padding(.horizontal, 18).padding(.vertical, 8).card()

            BigButton(title: "QİYMƏT ÇAP", icon: "printer.fill") {
                if settings.s.connectionType == .none { router.go(.settings); return }
                runPrint([(p, 1)], settings: settings.s, busy: $busy, toast: $toast)
            }
            BigButton(title: "YENİ SKAN", icon: "barcode.viewfinder", outlined: true) { newScan() }

            let inQueue = store.queue.first { $0.product.barcode == p.barcode }?.copies ?? 0
            HStack {
                Image(systemName: "list.bullet.rectangle.portrait.fill").foregroundColor(Theme.greenDark)
                VStack(alignment: .leading) {
                    Text("Çap siyahısı").bold()
                    Text(inQueue > 0 ? "Bu məhsul: \(inQueue) etiket • cəmi \(store.queueLabelCount)" : "Bu məhsul siyahıda yoxdur").font(.footnote)
                }
                Spacer()
                Button { let n = store.addToQueue(p.barcode); toast = "Çap siyahısına əlavə edildi (\(n) etiket)" } label: { Label("1", systemImage: "plus") }
                    .buttonStyle(.bordered)
            }
            .padding(14).background(Theme.green.opacity(0.14), in: RoundedRectangle(cornerRadius: 22))
            .onTapGesture { router.go(.queue) }

            HStack(spacing: 24) {
                Button { preview = true } label: { Label("Etiket önizləmə", systemImage: "eye") }
                Button { router.go(.edit(id: p.id, barcode: nil)) } label: { Label("Redaktə", systemImage: "pencil") }
            }.font(.subheadline.bold())
        }
    }

    private var notFound: some View {
        VStack(spacing: 14) {
            VStack(spacing: 8) {
                Image(systemName: "magnifyingglass").font(.system(size: 50)).foregroundColor(Theme.red)
                Text("MƏHSUL TAPILMADI").font(.title2.weight(.heavy))
                Text("Bu barkod bazada yoxdur").foregroundColor(.secondary)
                Text(barcode).font(.system(size: 24, weight: .bold, design: .monospaced)).tracking(2).padding(.top, 6)
            }
            .padding(24).frame(maxWidth: .infinity).background(Theme.red.opacity(0.12), in: RoundedRectangle(cornerRadius: 22))

            if showForm {
                VStack(alignment: .leading, spacing: 10) {
                    Text("Yeni məhsul").font(.title3.bold())
                    ProductFormFields(form: $form, currency: settings.s.currency, onScan: nil)
                    if let e = form.error { Text(e).foregroundColor(Theme.red).font(.subheadline.bold()) }
                }.padding(16).card()
                BigButton(title: "BAZAYA ƏLAVƏ ET", icon: "plus.circle.fill") {
                    guard let p = form.toProduct() else { return }
                    do { product = try store.save(p); toast = "Məhsul bazaya əlavə edildi ✓" }
                    catch { form.error = error.localizedDescription }
                }
            } else {
                BigButton(title: "YENİ MƏHSUL ƏLAVƏ ET", icon: "plus.circle.fill") { showForm = true }
            }
            BigButton(title: "YENİ SKAN", icon: "barcode.viewfinder", outlined: true) { newScan() }
        }
    }

    private func newScan() {
        // Skanerdən gəlmişiksə geri qayıt, yoxsa yeni skaner aç
        if router.path.count >= 2, case .scan = router.path[router.path.count - 2] { router.back() }
        else { router.back(); router.go(.scan(.normal)) }
    }
}

struct LabelPreviewSheet: View {
    let product: Product
    @EnvironmentObject var settings: SettingsStore
    @Environment(\.dismiss) private var dismiss
    @State private var copies = 1
    @State private var busy: String?
    @State private var toast: String?

    var body: some View {
        NavigationStack {
            VStack(spacing: 18) {
                let img = LabelRenderer.render(product, settings.s)
                Image(uiImage: img).interpolation(.none).resizable().scaledToFit()
                    .frame(maxWidth: img.size.width > img.size.height * 1.2 ? .infinity : 260)
                    .padding(8).background(Color.white).overlay(RoundedRectangle(cornerRadius: 6).stroke(Color.gray.opacity(0.4)))
                    .padding(20).frame(maxWidth: .infinity).background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 18))
                Text("\(LabelSpec.from(settings.s).title) • \(Int(img.size.width)) × \(Int(img.size.height)) nöqtə").font(.footnote).foregroundColor(.secondary)
                Stepper("Nüsxə sayı: \(copies)", value: $copies, in: 1...99).font(.headline)
                BigButton(title: "ÇAP ET (\(copies))", icon: "printer.fill") {
                    runPrint([(product, copies)], settings: settings.s, busy: $busy, toast: $toast)
                }
                Spacer()
            }
            .padding(16)
            .navigationTitle("Etiket önizləmə").navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Bağla") { dismiss() } }
            .busy(busy).toast($toast)
        }
    }
}

// MARK: - Form

struct ProductForm {
    var name = ""
    var barcode = ""
    var price = ""
    var code = ""
    var category = ""
    var error: String?

    init() {}
    init(_ p: Product) { name = p.name; barcode = p.barcode; price = Fmt.price(p.price); code = p.code; category = p.category }

    mutating func toProduct(id: Int64 = 0) -> Product? {
        let n = name.trimmingCharacters(in: .whitespaces), b = barcode.trimmingCharacters(in: .whitespaces)
        let pr = Fmt.parsePrice(price)
        if n.isEmpty { error = "Məhsul adını daxil edin" }
        else if b.isEmpty { error = "Barkodu daxil edin" }
        else if b.contains(where: { $0.isWhitespace }) { error = "Barkodda boşluq ola bilməz" }
        else if pr == nil { error = "Qiyməti düzgün daxil edin (məs: 2.50)" }
        else if pr! < 0 { error = "Qiymət mənfi ola bilməz" }
        else { error = nil }
        guard error == nil, let pr else { return nil }
        return Product(id: id, barcode: b, name: n, price: pr, code: code.trimmingCharacters(in: .whitespaces), category: category.trimmingCharacters(in: .whitespaces))
    }
}

struct ProductFormFields: View {
    @Binding var form: ProductForm
    let currency: String
    var onScan: (() -> Void)?

    var body: some View {
        VStack(spacing: 10) {
            field("Məhsul adı *", $form.name)
            HStack {
                field("Barkod *", $form.barcode, keyboard: .asciiCapable)
                if let onScan { Button(action: onScan) { Image(systemName: "barcode.viewfinder").font(.title2) } }
            }
            HStack {
                field("Satış qiyməti *", $form.price, keyboard: .decimalPad)
                Text(currency).foregroundColor(.secondary)
            }
            field("Məhsul kodu (istəyə görə)", $form.code)
            field("Kateqoriya (istəyə görə)", $form.category)
        }
    }

    private func field(_ title: String, _ text: Binding<String>, keyboard: UIKeyboardType = .default) -> some View {
        TextField(title, text: text)
            .keyboardType(keyboard)
            .autocorrectionDisabled()
            .padding(14)
            .background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 14))
    }
}

// MARK: - Redaktə

struct EditProductView: View {
    let productId: Int64?
    let initialBarcode: String?
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @Environment(\.dismiss) private var dismiss
    @State private var form = ProductForm()
    @State private var original: Product?
    @State private var loaded = false
    @State private var scanning = false
    @State private var confirmDelete = false

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                VStack(alignment: .leading, spacing: 10) {
                    ProductFormFields(form: $form, currency: settings.s.currency, onScan: { scanning = true })
                    if let o = original {
                        Text("Köhnə qiymət: \(Fmt.priceWithCurrency(o.price, settings.s.currency)) • Yenilənib: \(Fmt.dateTime(o.updatedAt))")
                            .font(.caption).foregroundColor(.secondary)
                    }
                    if let e = form.error { Text(e).foregroundColor(Theme.red).font(.subheadline.bold()) }
                }.padding(16).card()
                BigButton(title: "YADDA SAXLA", icon: "square.and.arrow.down.fill") {
                    guard let p = form.toProduct(id: original?.id ?? 0) else { return }
                    do { try store.save(p); dismiss() } catch { form.error = error.localizedDescription }
                }
            }.padding(16)
        }
        .background(Theme.background)
        .navigationTitle(productId != nil ? "Məhsulu redaktə et" : "Yeni məhsul")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if original != nil {
                Button(role: .destructive) { confirmDelete = true } label: { Image(systemName: "trash") }.tint(Theme.red)
            }
        }
        .onAppear {
            guard !loaded else { return }
            loaded = true
            if let id = productId, let p = store.product(id: id) { original = p; form = ProductForm(p) }
            else if let b = initialBarcode { form.barcode = b }
        }
        .fullScreenCover(isPresented: $scanning) {
            ScannerView(mode: .pick, onResult: { code in form.barcode = code; scanning = false })
        }
        .confirmationDialog("\"\(original?.name ?? "")\" bazadan silinsin?", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("Sil", role: .destructive) { if let o = original { store.delete(o); dismiss() } }
        }
    }
}

// MARK: - Məhsullar

struct ProductsView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @EnvironmentObject var router: Router
    @State private var query = ""
    @State private var list: [Product] = []
    @State private var toDelete: Product?
    @State private var toast: String?
    @State private var preview: Product?

    var body: some View {
        Group {
            if list.isEmpty && query.isEmpty {
                VStack {
                    EmptyStateView(icon: "shippingbox", title: "Hələ məhsul yoxdur", subtitle: "Excel faylından import edin və ya yeni məhsul əlavə edin.")
                    BigButton(title: "EXCEL İMPORT", icon: "square.and.arrow.down") { router.go(.importer) }.padding(.horizontal, 32)
                }
            } else {
                List {
                    ForEach(list) { p in
                        Button { router.go(.edit(id: p.id, barcode: nil)) } label: { row(p) }
                            .swipeActions(edge: .trailing) {
                                Button(role: .destructive) { toDelete = p } label: { Label("Sil", systemImage: "trash") }
                                Button { let n = store.addToQueue(p.barcode); toast = "\(p.name): siyahıda \(n) etiket" } label: { Label("Siyahıya", systemImage: "plus") }.tint(Theme.green)
                            }
                            .contextMenu {
                                Button { let n = store.addToQueue(p.barcode); toast = "\(p.name): siyahıda \(n) etiket" } label: { Label("Çap siyahısına əlavə et", systemImage: "plus") }
                                Button { preview = p } label: { Label("Önizləmə və çap", systemImage: "printer") }
                                Button { router.go(.edit(id: p.id, barcode: nil)) } label: { Label("Redaktə et", systemImage: "pencil") }
                                Button(role: .destructive) { toDelete = p } label: { Label("Sil", systemImage: "trash") }
                            }
                    }
                }.listStyle(.insetGrouped)
            }
        }
        .searchable(text: $query, prompt: "Ad, barkod və ya kod ilə axtar")
        .navigationTitle("Məhsullar (\(store.productCount))")
        .toolbar {
            Button { router.go(.importer) } label: { Image(systemName: "square.and.arrow.down") }
            Button { router.go(.edit(id: nil, barcode: nil)) } label: { Image(systemName: "plus") }
        }
        .onAppear { reload() }
        .onChange(of: query) { _ in reload() }
        .onChange(of: store.revision) { _ in reload() }
        .confirmationDialog("\"\(toDelete?.name ?? "")\" bazadan silinsin?", isPresented: Binding(get: { toDelete != nil }, set: { if !$0 { toDelete = nil } }), titleVisibility: .visible) {
            Button("Sil", role: .destructive) { if let p = toDelete { store.delete(p) }; toDelete = nil }
        }
        .sheet(item: $preview) { p in LabelPreviewSheet(product: p) }
        .toast($toast)
    }

    private func reload() { list = store.search(query) }

    private func row(_ p: Product) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 3) {
                Text(p.name).font(.headline).foregroundColor(.primary).lineLimit(2)
                Text(p.barcode).font(.system(.footnote, design: .monospaced)).foregroundColor(.secondary)
                if !p.category.isEmpty || !p.code.isEmpty {
                    HStack(spacing: 6) {
                        if !p.category.isEmpty { Pill(text: p.category, color: Theme.blue) }
                        if !p.code.isEmpty { Pill(text: "Kod: \(p.code)", color: .secondary) }
                    }
                }
            }
            Spacer()
            VStack(alignment: .trailing) {
                Text(Fmt.price(p.price)).font(.system(size: 22, weight: .heavy)).foregroundColor(Theme.green)
                Text(settings.s.currency).font(.caption).foregroundColor(.secondary)
            }
        }.padding(.vertical, 4)
    }
}

// MARK: - Tarixçə

struct HistoryView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @EnvironmentObject var router: Router
    @State private var confirm = false

    var body: some View {
        Group {
            if store.recent.isEmpty {
                EmptyStateView(icon: "clock", title: "Skan tarixçəsi boşdur", subtitle: "Skan etdiyiniz məhsullar burada görünəcək")
            } else {
                List(store.recent) { r in
                    Button { router.go(.result(r.barcode)) } label: {
                        HStack(spacing: 12) {
                            IconBubble(icon: r.found ? "checkmark.circle.fill" : "exclamationmark.triangle.fill", color: r.found ? Theme.green : Theme.red, size: 40)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(r.name ?? "Məhsul tapılmadı").font(.headline).foregroundColor(r.found ? .primary : Theme.red).lineLimit(1)
                                Text(r.barcode).font(.system(.footnote, design: .monospaced)).foregroundColor(.secondary)
                                Text(Fmt.dateTime(r.scannedAt)).font(.caption).foregroundColor(.secondary)
                            }
                            Spacer()
                            if let p = r.price { Text(Fmt.priceWithCurrency(p, settings.s.currency)).font(.headline.weight(.heavy)).foregroundColor(Theme.green) }
                        }
                    }
                }
            }
        }
        .navigationTitle("Son skanlar")
        .toolbar { if !store.recent.isEmpty { Button { confirm = true } label: { Image(systemName: "trash") } } }
        .confirmationDialog("Bütün skan tarixçəsi silinsin?", isPresented: $confirm, titleVisibility: .visible) {
            Button("Təmizlə", role: .destructive) { store.clearHistory() }
        }
    }
}
