// Runs exports. A foreground service (with a progress notification) keeps the
// process alive when the user leaves the app; FFmpeg itself runs on native
// threads, so encoding continues in the background.
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_foreground_task/flutter_foreground_task.dart';
import 'package:path_provider/path_provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../data/models/project.dart';
import '../media/ffmpeg_service.dart';
import '../remote/remote_service.dart';
import 'composition_builder.dart';
import 'overlay_renderer.dart';

enum ExportState { idle, preparing, running, done, failed, cancelled }

class ExportService extends ChangeNotifier {
  /// Set once the hardware encoder failed on this device (skip it next time this session).
  static bool _hardwareFailed = false;

  ExportService._();
  static final instance = ExportService._();

  ExportState state = ExportState.idle;
  double progress = 0;
  String? outputPath;
  String? error;

  static void initForegroundTask() {
    FlutterForegroundTask.init(
      androidNotificationOptions: AndroidNotificationOptions(
        channelId: 'nurpro_export',
        channelName: 'Export',
        channelDescription: 'Video export progress',
        onlyAlertOnce: true,
      ),
      iosNotificationOptions: const IOSNotificationOptions(showNotification: true, playSound: false),
      foregroundTaskOptions: ForegroundTaskOptions(
        eventAction: ForegroundTaskEventAction.nothing(),
        allowWakeLock: true,
      ),
    );
  }

  /// Copies a bundled asset (assets/...) to a real file FFmpeg can read.
  static Future<String> materializeAsset(String assetPath) async {
    final dir = await getTemporaryDirectory();
    final out = File('${dir.path}/asset_${assetPath.replaceAll('/', '_')}');
    if (!out.existsSync()) {
      final data = await rootBundle.load(assetPath);
      await out.writeAsBytes(data.buffer.asUint8List());
    }
    return out.path;
  }

  Future<void> _notify(String text) async {
    try {
      if (await FlutterForegroundTask.isRunningService) {
        await FlutterForegroundTask.updateService(notificationTitle: tr('ex.notifTitle'), notificationText: text);
      }
    } catch (_) {}
  }

  Future<String?> export(Project project, ExportSettings settings) async {
    state = ExportState.preparing;
    progress = 0;
    error = null;
    outputPath = null;
    notifyListeners();

    final tmp = await getTemporaryDirectory();
    final work = Directory('${tmp.path}/export_${DateTime.now().millisecondsSinceEpoch}')..createSync(recursive: true);
    try {
      // 1. Notification permission (Android 13+) and foreground service.
      try {
        final perm = await FlutterForegroundTask.checkNotificationPermission();
        if (perm != NotificationPermission.granted) await FlutterForegroundTask.requestNotificationPermission();
        await FlutterForegroundTask.startService(
          serviceTypes: [ForegroundServiceTypes.dataSync],
          notificationTitle: tr('ex.notifTitle'),
          notificationText: '0%',
        );
      } catch (e) {
        debugPrint('Foreground service unavailable: $e');
      }

      // 2. Bundled assets → files.
      final assets = <String, String>{};
      for (final a in project.audio) {
        if (a.path.startsWith('assets/')) assets[a.path] = await materializeAsset(a.path);
      }
      for (final o in project.overlays) {
        final p = o.imagePath;
        if (p != null && p.startsWith('assets/')) assets[p] = await materializeAsset(p);
      }

      // 3. Rasterize text & emoji overlays at the export resolution.
      final (w, _) = project.ratio.sizeFor(settings.shortSide);
      final images = <String, String>{};
      for (final o in project.overlays) {
        final out = '${work.path}/ov_${o.id}.png';
        if (o.kind == OverlayKind.text && o.text != null) {
          await Rasterizer.text(o.text!, w.toDouble(), out);
          images[o.id] = out;
        } else if (o.kind == OverlayKind.sticker && o.emoji != null) {
          await Rasterizer.emoji(o.emoji!, w.toDouble(), out);
          images[o.id] = out;
        }
      }
      String? wm;
      if (settings.watermark) {
        wm = '${work.path}/watermark.png';
        await Rasterizer.watermark(wm);
      }

      // 4. Build graph, render requested masks.
      final cmd = CompositionBuilder(
        project: project,
        settings: settings,
        overlayImages: images,
        workDir: work.path,
        watermarkPath: wm,
        assetResolver: (p) => assets[p] ?? p,
      ).build();
      for (final m in cmd.masks) {
        await Rasterizer.mask(m);
      }

      // 5. Encode.
      state = ExportState.running;
      notifyListeners();
      var lastPct = -1;
      void onTime(int ms) {
        progress = (ms / 1000 / cmd.duration).clamp(0.0, 1.0);
        final pct = (progress * 100).floor();
        if (pct != lastPct) {
          lastPct = pct;
          _notify('$pct%');
          notifyListeners();
        }
      }

      // Hardware encoder first; fall back to x264 if this device's MediaCodec refuses.
      var r = _hardwareFailed
          ? await FfmpegService.instance.run(cmd.softwareArgs, onTimeMs: onTime)
          : await FfmpegService.instance.run(cmd.args, onTimeMs: onTime);
      if (!r.ok && !r.cancelled && !_hardwareFailed) {
        _hardwareFailed = true;
        progress = 0;
        lastPct = -1;
        notifyListeners();
        r = await FfmpegService.instance.run(cmd.softwareArgs, onTimeMs: onTime);
      }
      if (r.cancelled) {
        state = ExportState.cancelled;
      } else if (r.ok && File(settings.outPath).existsSync()) {
        state = ExportState.done;
        RemoteService.instance.logExport();
        progress = 1;
        outputPath = settings.outPath;
      } else {
        state = ExportState.failed;
        error = r.logs.length > 600 ? r.logs.substring(r.logs.length - 600) : r.logs;
      }
    } catch (e) {
      state = ExportState.failed;
      error = '$e';
    } finally {
      try {
        await FlutterForegroundTask.stopService();
      } catch (_) {}
      try {
        work.deleteSync(recursive: true);
      } catch (_) {}
      notifyListeners();
    }
    return outputPath;
  }

  Future<void> cancel() => FfmpegService.instance.cancel();

  void reset() {
    state = ExportState.idle;
    progress = 0;
    notifyListeners();
  }
}
