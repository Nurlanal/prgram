import SwiftUI

enum Theme {
    static let green = Color(red: 0.176, green: 0.718, blue: 0.482)      // #2DB77B
    static let greenDark = Color(red: 0.122, green: 0.561, blue: 0.373)  // #1F8F5F
    static let mint = Color(red: 0.333, green: 0.8, blue: 0.612)         // #55CC9C
    static let orange = Color(red: 0.961, green: 0.651, blue: 0.137)
    static let red = Color(red: 0.937, green: 0.31, blue: 0.42)
    static let blue = Color(red: 0.227, green: 0.525, blue: 1.0)
    static let purple = Color(red: 0.557, green: 0.424, blue: 0.937)
    static let background = Color(.systemGroupedBackground)
    static let card = Color(.secondarySystemGroupedBackground)

    static var header: LinearGradient { LinearGradient(colors: [mint, green], startPoint: .top, endPoint: .bottom) }
}

struct CardModifier: ViewModifier {
    func body(content: Content) -> some View {
        content.background(Theme.card, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
            .shadow(color: .black.opacity(0.05), radius: 4, y: 1)
    }
}

extension View {
    func card() -> some View { modifier(CardModifier()) }

    /// Ekranın altında qısa bildiriş.
    func toast(_ message: Binding<String?>) -> some View {
        overlay(alignment: .bottom) {
            if let m = message.wrappedValue {
                Text(m).font(.subheadline.weight(.semibold)).foregroundColor(.white).multilineTextAlignment(.center)
                    .padding(.horizontal, 18).padding(.vertical, 12)
                    .background(Color.black.opacity(0.85), in: RoundedRectangle(cornerRadius: 16))
                    .padding(.horizontal, 24).padding(.bottom, 110)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                    .onTapGesture { message.wrappedValue = nil }
                    .task(id: m) {
                        try? await Task.sleep(nanoseconds: 3_500_000_000)
                        if message.wrappedValue == m { withAnimation { message.wrappedValue = nil } }
                    }
            }
        }
        .animation(.easeInOut, value: message.wrappedValue)
    }

    func busy(_ text: String?) -> some View {
        overlay {
            if let text {
                ZStack {
                    Color.black.opacity(0.3).ignoresSafeArea()
                    HStack(spacing: 14) { ProgressView(); Text(text).font(.headline) }
                        .padding(24).background(Theme.card, in: RoundedRectangle(cornerRadius: 20))
                }
            }
        }
    }
}

struct BigButton: View {
    let title: String
    var icon: String?
    var color: Color = Theme.green
    var outlined = false
    var disabled = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 10) {
                if let icon { Image(systemName: icon).font(.title3.weight(.semibold)) }
                Text(title).font(.system(size: 18, weight: .bold))
            }
            .frame(maxWidth: .infinity).frame(height: 58)
            .foregroundColor(outlined ? color : .white)
            .background {
                if outlined { RoundedRectangle(cornerRadius: 18).stroke(Color(.separator), lineWidth: 1.2) }
                else { RoundedRectangle(cornerRadius: 18).fill(disabled ? Color.gray.opacity(0.4) : color) }
            }
        }
        .disabled(disabled)
    }
}

struct IconBubble: View {
    let icon: String
    let color: Color
    var size: CGFloat = 44
    var body: some View {
        Image(systemName: icon).font(.system(size: size * 0.45, weight: .semibold)).foregroundColor(color)
            .frame(width: size, height: size).background(color.opacity(0.15), in: Circle())
    }
}

struct CircleButton: View {
    let icon: String
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            Image(systemName: icon).font(.headline).foregroundColor(.white)
                .frame(width: 46, height: 46).background(.black.opacity(0.45), in: Circle())
        }
    }
}

struct Pill: View {
    let text: String
    let color: Color
    var body: some View {
        Text(text).font(.caption.bold()).foregroundColor(color)
            .padding(.horizontal, 10).padding(.vertical, 4).background(color.opacity(0.14), in: Capsule())
    }
}

struct InfoRow: View {
    let label: String
    let value: String
    var body: some View {
        HStack {
            Text(label).foregroundColor(.secondary)
            Spacer()
            Text(value.isEmpty ? "—" : value).font(.body.weight(.semibold)).multilineTextAlignment(.trailing)
        }.padding(.vertical, 6)
    }
}

struct EmptyStateView: View {
    let icon: String
    let title: String
    var subtitle = ""
    var body: some View {
        VStack(spacing: 12) {
            IconBubble(icon: icon, color: Theme.green, size: 76)
            Text(title).font(.title3.bold()).multilineTextAlignment(.center)
            if !subtitle.isEmpty { Text(subtitle).foregroundColor(.secondary).multilineTextAlignment(.center) }
        }.padding(32)
    }
}

/// Barkod şəkli (ağ fonda xətlər + rəqəmlər).
struct BarcodeImage: View {
    let code: String
    var body: some View {
        VStack(spacing: 4) {
            if let f = BarcodeUtils.labelFormat(code, preference: "AUTO"), let m = BarcodeEncoder.modules(code, f) {
                Canvas { ctx, size in
                    let w = size.width / CGFloat(m.count)
                    for (i, on) in m.enumerated() where on {
                        ctx.fill(Path(CGRect(x: CGFloat(i) * w, y: 0, width: w + 0.3, height: size.height)), with: .color(.black))
                    }
                }.frame(height: 48)
            }
            Text(code).font(.system(size: 14, design: .monospaced)).tracking(3).foregroundColor(.black).lineLimit(1)
        }
        .padding(.horizontal, 14).padding(.vertical, 8)
        .background(Color.white, in: RoundedRectangle(cornerRadius: 12))
        .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color(.separator).opacity(0.5)))
    }
}
