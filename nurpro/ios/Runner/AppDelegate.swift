import Flutter
import UIKit
import Speech

/// Nurpro iOS host.
///  - nurpro/speech : on-device (when available) transcription of WAV chunks via SFSpeechRecognizer.
///  - nurpro/share  : iOS has no per-package share target; returns false so Dart falls back to the share sheet.
@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    guard let registrar = engineBridge.pluginRegistry.registrar(forPlugin: "NurproChannels") else { return }
    let messenger = registrar.messenger()

    FlutterMethodChannel(name: "nurpro/speech", binaryMessenger: messenger).setMethodCallHandler { call, result in
      switch call.method {
      case "isAvailable":
        SFSpeechRecognizer.requestAuthorization { status in
          DispatchQueue.main.async { result(status == .authorized) }
        }
      case "transcribe":
        guard let args = call.arguments as? [String: Any],
              let path = args["path"] as? String else {
          result(FlutterError(code: "args", message: "path missing", details: nil)); return
        }
        let locale = (args["locale"] as? String) ?? "en-US"
        guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: locale)),
              recognizer.isAvailable else { result(""); return }
        let request = SFSpeechURLRecognitionRequest(url: URL(fileURLWithPath: path))
        if recognizer.supportsOnDeviceRecognition { request.requiresOnDeviceRecognition = true }
        var done = false
        recognizer.recognitionTask(with: request) { res, err in
          if done { return }
          if let res = res, res.isFinal {
            done = true
            DispatchQueue.main.async { result(res.bestTranscription.formattedString) }
          } else if err != nil {
            done = true
            DispatchQueue.main.async { result("") }
          }
        }
      default:
        result(FlutterMethodNotImplemented)
      }
    }

    FlutterMethodChannel(name: "nurpro/share", binaryMessenger: messenger).setMethodCallHandler { _, result in
      result(false)
    }
  }
}
