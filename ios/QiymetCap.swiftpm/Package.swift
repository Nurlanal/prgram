// swift-tools-version: 5.9

// Xcode (Mac) və ya Swift Playgrounds (iPad) ilə açın: QiymetCap.swiftpm qovluğuna iki dəfə klikləyin.
import PackageDescription
import AppleProductTypes

let package = Package(
    name: "QiymetCap",
    platforms: [
        .iOS("16.0")
    ],
    products: [
        .iOSApplication(
            name: "QiymetCap",
            targets: ["AppModule"],
            bundleIdentifier: "az.qiymetcap.ios",
            teamIdentifier: "",
            displayVersion: "1.0",
            bundleVersion: "1",
            accentColor: .presetColor(.green),
            supportedDeviceFamilies: [
                .pad,
                .phone
            ],
            supportedInterfaceOrientations: [
                .portrait
            ],
            capabilities: [
                .camera(purposeString: "Kamera yalnız barkod skan etmək üçün istifadə olunur."),
                .bluetoothAlways(purposeString: "Bluetooth (BLE) termal printerə qoşulmaq üçün."),
                .localNetwork(purposeString: "Lokal şəbəkədəki Wi-Fi printerə qoşulmaq üçün.")
            ]
        )
    ],
    targets: [
        .executableTarget(
            name: "AppModule",
            path: "Sources/AppModule"
        )
    ]
)
