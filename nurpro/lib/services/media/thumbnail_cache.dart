// Generates and caches timeline filmstrip frames and project thumbnails.
import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

import 'ffmpeg_service.dart';

class ThumbnailCache extends ChangeNotifier {
  ThumbnailCache._();
  static final instance = ThumbnailCache._();

  final _strips = <String, List<String>>{}; // media path -> frames (1/sec)
  final _pending = <String>{};
  Future<void> _queue = Future.value();

  /// Frames sampled once per second from [path]; empty while generating.
  List<String> strip(String path, {bool isImage = false}) {
    if (isImage) return [path];
    final s = _strips[path];
    if (s != null) return s;
    if (_pending.add(path)) {
      // Serialize generation so FFmpeg sessions don't pile up.
      _queue = _queue.then((_) => _generate(path));
    }
    return const [];
  }

  Future<void> _generate(String path) async {
    final tmp = await getTemporaryDirectory();
    final dir = '${tmp.path}/strip_${path.hashCode.toUnsigned(32)}';
    var frames = <String>[];
    if (Directory(dir).existsSync()) {
      frames = Directory(dir).listSync().map((e) => e.path).where((p) => p.endsWith('.jpg')).toList()..sort();
    }
    if (frames.isEmpty) frames = await FfmpegService.instance.filmstrip(path, dir, every: 1, h: 96);
    _strips[path] = frames;
    _pending.remove(path);
    notifyListeners();
  }

  /// Project cover thumbnail from the first clip.
  static Future<String?> cover(String mediaPath, bool isImage, String out) async {
    if (isImage) return mediaPath;
    return FfmpegService.instance.frameAt(mediaPath, 0.2, out, w: 360);
  }
}
