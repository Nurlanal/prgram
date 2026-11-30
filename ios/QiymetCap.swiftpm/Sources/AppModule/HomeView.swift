import SwiftUI

struct HomeView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var settings: SettingsStore
    @EnvironmentObject var router: Router

    private struct Item: Identifiable { let title, subtitle, icon: String; let color: Color; let route: Route; var id: String { title } }

    var body: some View {
        ZStack(alignment: .bottom) {
            ScrollView {
                VStack(spacing: 0) {
                    header
                    scanCard.padding(16)
                    menu.padding(.horizontal, 16)
                    recent
                }.padding(.bottom, 120)
            }
            .background(Theme.background)
            .ignoresSafeArea(edges: .top)
            bottomBar
        }
        .navigationBarHidden(true)
        .alert("Xoş gəlmisiniz!", isPresented: Binding(get: { !settings.s.warningShown }, set: { _ in })) {
            Button("Başa düşdüm") { settings.s.warningShown = true }
        } message: {
            Text("Qiymət Çap tam OFFLINE işləyir: məhsullar yalnız bu telefonda saxlanılır və heç bir serverə göndərilmir.\n\n⚠ Proqram silinərsə bütün məhsul bazası itəcək. Parametrlər → \"Backup yarat\" ilə mütəmadi ehtiyat nüsxə saxlayın.")
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(spacing: 12) {
                Image(systemName: "tag.fill").foregroundColor(.white).frame(width: 42, height: 42).background(.white.opacity(0.25), in: Circle())
                VStack(alignment: .leading) {
                    Text("Qiymət Çap").font(.title2.bold()).foregroundColor(.white)
                    Text(settings.s.storeName).font(.subheadline).foregroundColor(.white.opacity(0.85)).lineLimit(1)
                }
                Spacer()
                Text("● OFFLINE").font(.caption.bold()).foregroundColor(.white).padding(.horizontal, 12).padding(.vertical, 6).background(.white.opacity(0.22), in: Capsule())
            }
            Text("Bugünkü vəziyyət").font(.headline).foregroundColor(.white)
            HStack(spacing: 10) {
                stat("Məhsul sayı", "\(store.productCount)", nil, nil)
                stat("Son import", settings.s.lastImportAt > 0 ? Fmt.date(settings.s.lastImportAt) : "—",
                     settings.s.lastImportAt > 0 ? Fmt.time(settings.s.lastImportAt) : "edilməyib", nil)
                let ok = PrinterManager.isConfigured(settings.s)
                stat("Printer", settings.s.connectionType == .none ? "Yoxdur" : settings.s.connectionType.title, ok ? "seçilib" : "qoşulmayıb", ok ? Theme.green : Theme.red)
                    .onTapGesture { router.go(.settings) }
            }
        }
        .padding(.horizontal, 20).padding(.top, 60).padding(.bottom, 22)
        .background(Theme.header)
        .clipShape(UnevenRoundedCorners(radius: 32))
    }

    private func stat(_ title: String, _ value: String, _ sub: String?, _ dot: Color?) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.caption2).foregroundColor(.secondary)
            HStack(spacing: 5) {
                if let dot { Circle().fill(dot).frame(width: 8, height: 8) }
                Text(value).font(.system(size: 15, weight: .heavy)).lineLimit(1).minimumScaleFactor(0.7)
            }
            if let sub { Text(sub).font(.caption2).foregroundColor(.secondary).lineLimit(1) }
            else { Capsule().fill(Theme.orange).frame(height: 4) }
        }
        .padding(10).frame(maxWidth: .infinity, minHeight: 86, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 16))
    }

    private var scanCard: some View {
        Button { router.go(.scan(.normal)) } label: {
            HStack(spacing: 16) {
                Image(systemName: "barcode.viewfinder").font(.system(size: 34)).foregroundColor(.white)
                    .frame(width: 60, height: 60).background(.white.opacity(0.22), in: RoundedRectangle(cornerRadius: 18))
                VStack(alignment: .leading, spacing: 2) {
                    Text("BARKOD SKAN ET").font(.system(size: 20, weight: .heavy)).foregroundColor(.white)
                    Text("Kamera ilə qiyməti dərhal tap").font(.subheadline).foregroundColor(.white.opacity(0.9))
                }
                Spacer()
                Image(systemName: "chevron.right").font(.title2.bold()).foregroundColor(.white)
            }
            .padding(.horizontal, 20).frame(height: 96)
            .background(Theme.green, in: RoundedRectangle(cornerRadius: 24))
            .shadow(color: Theme.green.opacity(0.3), radius: 8, y: 4)
        }
    }

    private var menu: some View {
        let q = store.queueLabelCount
        let items = [
            Item(title: "EXCEL İMPORT", subtitle: "Məhsulları yüklə", icon: "square.and.arrow.down.fill", color: Theme.greenDark, route: .importer),
            Item(title: "MƏHSULLAR", subtitle: "\(store.productCount) məhsul", icon: "shippingbox.fill", color: Theme.blue, route: .products),
            Item(title: "SON SKANLAR", subtitle: "Tarixçə", icon: "clock.arrow.circlepath", color: Theme.purple, route: .history),
            Item(title: "QİYMƏT ÇAP", subtitle: q > 0 ? "\(q) etiket siyahıda" : "Çap siyahısı", icon: "printer.fill", color: Theme.orange, route: .queue),
            Item(title: "YENİ MƏHSUL", subtitle: "Əl ilə əlavə et", icon: "plus.square.fill", color: .teal, route: .edit(id: nil, barcode: nil)),
            Item(title: "PARAMETRLƏR", subtitle: "Printer, etiket", icon: "gearshape.fill", color: .gray, route: .settings),
        ]
        return LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
            ForEach(items) { it in
                Button { router.go(it.route) } label: {
                    VStack(alignment: .leading) {
                        IconBubble(icon: it.icon, color: it.color)
                        Spacer()
                        Text(it.title).font(.system(size: 15, weight: .heavy)).foregroundColor(.primary).lineLimit(1).minimumScaleFactor(0.8)
                        Text(it.subtitle).font(.caption).foregroundColor(.secondary).lineLimit(1)
                    }
                    .padding(16).frame(maxWidth: .infinity, minHeight: 118, alignment: .leading).card()
                }
            }
        }
    }

    @ViewBuilder
    private var recent: some View {
        if !store.recent.isEmpty {
            HStack {
                Text("Son skanlar").font(.headline)
                Spacer()
                Button("Hamısı") { router.go(.history) }.font(.subheadline.bold())
            }.padding(.horizontal, 20).padding(.top, 22).padding(.bottom, 8)
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 10) {
                    ForEach(store.recent.prefix(8)) { r in
                        Button { router.go(.result(r.barcode)) } label: {
                            VStack(alignment: .leading, spacing: 4) {
                                HStack(spacing: 6) {
                                    Image(systemName: r.found ? "checkmark.circle.fill" : "exclamationmark.triangle.fill").foregroundColor(r.found ? Theme.green : Theme.red)
                                    Text(Fmt.time(r.scannedAt)).font(.caption).foregroundColor(.secondary)
                                }
                                Text(r.name ?? "Tapılmadı").font(.subheadline.bold()).foregroundColor(.primary).lineLimit(1)
                                Text(r.barcode).font(.caption).foregroundColor(.secondary).lineLimit(1)
                                if let p = r.price { Text(Fmt.priceWithCurrency(p, settings.s.currency)).font(.headline.weight(.heavy)).foregroundColor(Theme.green) }
                            }
                            .padding(14).frame(width: 170, alignment: .leading).card()
                        }
                    }
                }.padding(.horizontal, 16)
            }
        }
    }

    private var bottomBar: some View {
        ZStack(alignment: .top) {
            HStack {
                VStack(spacing: 2) {
                    Image(systemName: "house.fill")
                    Text("Ana səhifə").font(.caption.bold())
                }.foregroundColor(Theme.green).frame(maxWidth: .infinity)
                Spacer().frame(width: 80)
                Button { router.go(.settings) } label: {
                    VStack(spacing: 2) { Image(systemName: "gearshape.fill"); Text("Parametrlər").font(.caption) }
                        .foregroundColor(.secondary).frame(maxWidth: .infinity)
                }
            }
            .frame(height: 64).padding(.horizontal, 24).padding(.bottom, 20)
            .background(Theme.card.shadow(.drop(color: .black.opacity(0.08), radius: 10)), in: UnevenRoundedCorners(radius: 28, top: true))
            Button { router.go(.scan(.normal)) } label: {
                Image(systemName: "barcode.viewfinder").font(.system(size: 30, weight: .semibold)).foregroundColor(.white)
                    .frame(width: 72, height: 72).background(Theme.green, in: Circle())
                    .shadow(color: Theme.green.opacity(0.4), radius: 10, y: 4)
            }.offset(y: -28)
        }
        .ignoresSafeArea(edges: .bottom)
    }
}

/// Yalnız altdan (və ya yalnız üstdən) yuvarlaq künclər (iOS 16 uyğun).
struct UnevenRoundedCorners: Shape {
    var radius: CGFloat
    var top = false
    func path(in rect: CGRect) -> Path {
        let corners: UIRectCorner = top ? [.topLeft, .topRight] : [.bottomLeft, .bottomRight]
        return Path(UIBezierPath(roundedRect: rect, byRoundingCorners: corners, cornerRadii: CGSize(width: radius, height: radius)).cgPath)
    }
}
