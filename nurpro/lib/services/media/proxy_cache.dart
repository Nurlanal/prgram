// Lightweight preview copies of big videos.
//
// Phone cameras record 4K / 1080p60 HEVC at high bitrates. Decoding that live
// (sometimes two clips at once during a transition, plus PIPs) is what makes
// the editor preview stutter on many phones. In the background each such video
// is transcoded once to a 720p H.264 copy with the same timing and sound; the
// preview plays that copy, export still reads the original file.
import 'dart:async';
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

import 'ffmpeg_service.dart';

class ProxyCache extends ChangeNotifier {
  ProxyCache._();
  static final instance = ProxyCache._();

  static const _shortSide = 720;

  final _ready = <String, String>{}; // original -> proxy
  final _failed = <String>{};
  final _pending = <String>{};
  Future<void> _queue = Future.value();
  Directory? _dir;

  /// Path to play in the preview for [path] (the proxy once it exists).
  /// Starts generating one if the video is bigger than 720p.
  String previewPath(String path, int width, int height) {
    final p = _ready[path];
    if (p != null) return p;
    if (_failed.contains(path) || math.min(width, height) <= _shortSide) return path;
    if (_pending.add(path)) _queue = _queue.then((_) => _make(path));
    return path;
  }

  /// The proxy for [path] could not be played: use the original from now on.
  void reject(String path) {
    _ready.remove(path);
    _failed.add(path);
  }

  Future<void> _make(String path) async {
    try {
      _dir ??= await Directory('${(await getTemporaryDirectory()).path}/proxies').create(recursive: true);
      final st = await File(path).stat();
      final out = '${_dir!.path}/${Object.hash(path, st.size, st.modified.millisecondsSinceEpoch).toUnsigned(32)}.mp4';
      if (!File(out).existsSync() || File(out).lengthSync() == 0) {
        final tmp = '$out.part.mp4';
        List<String> args(List<String> enc) => [
              '-i', path,
              '-map', '0:v:0', '-map', '0:a:0?',
              // Short side 720, keep aspect; autorotation is applied by ffmpeg.
              '-vf', "scale='if(gt(iw,ih),-2,$_shortSide)':'if(gt(iw,ih),$_shortSide,-2)'",
              ...enc,
              '-pix_fmt', 'yuv420p',
              '-c:a', 'aac', '-b:a', '128k',
              '-movflags', '+faststart',
              tmp,
            ];
        // Hardware encoder first (fast, cool), software as a fallback.
        var r = await FfmpegService.instance.run(
            args(['-c:v', 'h264_mediacodec', '-b:v', '5M', '-g', '15']),
            collectLogs: false,
            background: true);
        if (!r.ok) {
          r = await FfmpegService.instance.run(
              args(['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-g', '15']),
              collectLogs: false,
              background: true);
        }
        if (!r.ok) {
          _failed.add(path);
          return;
        }
        await File(tmp).rename(out);
      }
      _ready[path] = out;
      notifyListeners();
    } catch (e) {
      debugPrint('proxy failed: $e');
      _failed.add(path);
    } finally {
      _pending.remove(path);
    }
  }
}
