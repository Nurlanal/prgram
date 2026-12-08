// Thin, testable wrapper around ffmpeg_kit plus all clip-level processing
// tools that need to write a new media file (reverse, stabilize, smooth
// slow-mo, enhance, object removal, freeze frame, audio extraction…).
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:ffmpeg_kit_flutter_new_min_gpl/ffmpeg_kit.dart';
import 'package:ffmpeg_kit_flutter_new_min_gpl/ffmpeg_kit_config.dart';
import 'package:ffmpeg_kit_flutter_new_min_gpl/ffprobe_kit.dart';
import 'package:ffmpeg_kit_flutter_new_min_gpl/return_code.dart';
import 'package:flutter/foundation.dart';

import '../../data/models/project.dart';

class ProbeResult {
  ProbeResult({required this.duration, required this.width, required this.height, required this.hasAudio, required this.hasVideo});
  final double duration;
  final int width, height;
  final bool hasAudio, hasVideo;
}

class FfmpegResult {
  FfmpegResult(this.ok, this.logs, {this.cancelled = false});
  final bool ok;
  final bool cancelled;
  final String logs;
}

class FfmpegService {
  FfmpegService._();
  static final instance = FfmpegService._();

  int? _currentSessionId;

  /// Runs FFmpeg with [args]. [onTimeMs] reports processed output time.
  Future<FfmpegResult> run(List<String> args,
      {void Function(int timeMs)? onTimeMs, bool collectLogs = true, bool background = false}) async {
    final done = Completer<FfmpegResult>();
    final logs = StringBuffer();
    debugPrint('ffmpeg ${args.join(' ')}');
    final session = await FFmpegKit.executeWithArgumentsAsync(
      ['-hide_banner', '-y', ...args],
      (s) async {
        final rc = await s.getReturnCode();
        if (!done.isCompleted) {
          done.complete(FfmpegResult(ReturnCode.isSuccess(rc), logs.toString(), cancelled: ReturnCode.isCancel(rc)));
        }
      },
      collectLogs ? (log) => logs.write(log.getMessage()) : null,
      onTimeMs == null ? null : (stat) => onTimeMs(stat.getTime().toInt()),
    );
    // Background jobs (preview proxies) must not be what cancel() stops.
    if (!background) _currentSessionId = session.getSessionId();
    final r = await done.future;
    if (!background) _currentSessionId = null;
    if (!r.ok && !r.cancelled) {
      final tail = r.logs.length > 1500 ? r.logs.substring(r.logs.length - 1500) : r.logs;
      debugPrint('ffmpeg failed: $tail');
    }
    return r;
  }

  Future<void> cancel() async {
    if (_currentSessionId != null) await FFmpegKit.cancel(_currentSessionId);
  }

  Future<void> configure() async {
    try {
      await FFmpegKitConfig.setLogLevel(32); // info: needed for silencedetect/showinfo parsing
    } catch (_) {}
  }

  // ---------------------------------------------------------------- probing

  Future<ProbeResult> probe(String path) async {
    final s = await FFprobeKit.executeWithArguments(
        ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path]);
    final out = await s.getOutput() ?? '{}';
    try {
      final start = out.indexOf('{');
      final j = jsonDecode(out.substring(start < 0 ? 0 : start)) as Map<String, dynamic>;
      final streams = (j['streams'] as List? ?? []).cast<Map<String, dynamic>>();
      final v = streams.where((e) => e['codec_type'] == 'video').firstOrNull;
      final a = streams.where((e) => e['codec_type'] == 'audio').firstOrNull;
      var w = (v?['width'] as num?)?.toInt() ?? 1080;
      var h = (v?['height'] as num?)?.toInt() ?? 1920;
      // Phone videos are often stored landscape with a rotation flag.
      var rot = int.tryParse('${(v?['tags'] as Map?)?['rotate'] ?? ''}') ?? 0;
      for (final sd in (v?['side_data_list'] as List? ?? [])) {
        final r = (sd as Map)['rotation'];
        if (r is num) rot = r.toInt();
      }
      if (rot.abs() % 180 == 90) {
        final t = w;
        w = h;
        h = t;
      }
      final dur = double.tryParse('${(j['format'] as Map?)?['duration'] ?? ''}') ??
          double.tryParse('${v?['duration'] ?? ''}') ??
          0;
      return ProbeResult(duration: dur, width: w, height: h, hasAudio: a != null, hasVideo: v != null);
    } catch (e) {
      debugPrint('probe parse error $e');
      return ProbeResult(duration: 0, width: 1080, height: 1920, hasAudio: false, hasVideo: true);
    }
  }

  // ------------------------------------------------------------- thumbnails

  /// Single frame at [t] seconds as JPEG, width [w].
  Future<String?> frameAt(String input, double t, String out, {int w = 320}) async {
    final r = await run([
      '-ss', t.toStringAsFixed(3), '-i', input, '-frames:v', '1', //
      '-vf', 'scale=$w:-2', '-q:v', '4', out,
    ], collectLogs: false);
    return r.ok && File(out).existsSync() ? out : null;
  }

  /// Filmstrip frames (one every [every] seconds) into [dir]/f_0001.jpg …
  Future<List<String>> filmstrip(String input, String dir, {double every = 1, int h = 96}) async {
    Directory(dir).createSync(recursive: true);
    final r = await run([
      '-i', input, '-vf', 'fps=1/${every.toStringAsFixed(3)},scale=-2:$h', '-q:v', '6', '$dir/f_%04d.jpg', //
    ], collectLogs: false);
    if (!r.ok) return [];
    final files = Directory(dir).listSync().whereType<File>().map((f) => f.path).where((p) => p.endsWith('.jpg')).toList()
      ..sort();
    return files;
  }

  // --------------------------------------------------------- clip processing
  // Each tool reads the clip's current trimmed range and writes a new file
  // whose duration equals that range; callers reset trimStart/trimEnd.

  List<String> _rangeIn(MediaClip c) => [
        '-ss', c.trimStart.toStringAsFixed(3), '-t', c.trimmedSource.toStringAsFixed(3), '-i', c.path, //
      ];

  List<String> get _enc => [
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', //
        '-c:a', 'aac', '-b:a', '192k',
      ];

  Future<bool> reverse(MediaClip c, String out) async {
    final r = await run([..._rangeIn(c), '-vf', 'reverse', if (c.hasAudio) ...['-af', 'areverse'], ..._enc, out]);
    return r.ok;
  }

  /// Two-pass vid.stab stabilization.
  Future<bool> stabilize(MediaClip c, String out, String trf, {void Function(double)? progress}) async {
    final p1 = await run([..._rangeIn(c), '-vf', 'vidstabdetect=shakiness=6:accuracy=12:result=$trf', '-f', 'null', '-'],
        onTimeMs: (ms) => progress?.call(0.5 * ms / 1000 / c.trimmedSource));
    if (!p1.ok) return false;
    final p2 = await run([
      ..._rangeIn(c), '-vf', 'vidstabtransform=input=$trf:smoothing=20:zoom=2,unsharp=5:5:0.6:3:3:0.4', //
      ..._enc, out,
    ], onTimeMs: (ms) => progress?.call(0.5 + 0.5 * ms / 1000 / c.trimmedSource));
    return p2.ok;
  }

  /// Motion-compensated frame interpolation so slowed-down playback stays smooth.
  Future<bool> interpolate(MediaClip c, String out, {int fps = 120, void Function(double)? progress}) async {
    final r = await run([
      ..._rangeIn(c), '-vf', 'minterpolate=fps=$fps:mi_mode=mci:mc_mode=aobmc:vsbmc=1', ..._enc, out, //
    ], onTimeMs: (ms) => progress?.call(ms / 1000 / c.trimmedSource));
    return r.ok;
  }

  /// Upscale ×2 (capped at 2160 short side) + denoise + sharpen.
  Future<bool> enhance(MediaClip c, String out, {void Function(double)? progress}) async {
    final short = c.width < c.height ? c.width : c.height;
    final factor = (2160 / short).clamp(1.0, 2.0);
    final vf = 'hqdn3d=1.5:1.5:6:6,scale=trunc(iw*${factor.toStringAsFixed(3)}/2)*2:-2:flags=lanczos,'
        'unsharp=5:5:1.0:5:5:0.0,eq=contrast=1.04:saturation=1.06';
    final r = await run([..._rangeIn(c), '-vf', vf, ..._enc, out],
        onTimeMs: (ms) => progress?.call(ms / 1000 / c.trimmedSource));
    return r.ok;
  }

  /// Removes an object by in-painting the region from its surroundings (delogo).
  Future<bool> removeRegion(MediaClip c, NRect r, String out, {void Function(double)? progress}) async {
    int ev(double v) => v.round();
    final x = ev(r.x * c.width).clamp(1, c.width - 4);
    final y = ev(r.y * c.height).clamp(1, c.height - 4);
    final w = ev(r.w * c.width).clamp(2, c.width - x - 2);
    final h = ev(r.h * c.height).clamp(2, c.height - y - 2);
    final res = await run([..._rangeIn(c), '-vf', 'delogo=x=$x:y=$y:w=$w:h=$h', ..._enc, out],
        onTimeMs: (ms) => progress?.call(ms / 1000 / c.trimmedSource));
    return res.ok;
  }

  Future<bool> extractAudio(MediaClip c, String out) async {
    final r = await run([..._rangeIn(c), '-vn', '-c:a', 'aac', '-b:a', '192k', out]);
    return r.ok;
  }

  /// Decodes audio to mono float32 PCM for analysis (beats / silence).
  Future<bool> decodePcm(String input, String out, {int rate = 11025, double? start, double? dur}) async {
    final r = await run([
      if (start != null) ...['-ss', start.toStringAsFixed(3)],
      if (dur != null) ...['-t', dur.toStringAsFixed(3)],
      '-i', input, '-vn', '-ac', '1', '-ar', '$rate', '-f', 'f32le', out, //
    ], collectLogs: false);
    return r.ok;
  }

  /// Raw grayscale frames for the motion tracker.
  Future<bool> grayFrames(String input, String out, {required double start, required double dur, int fps = 10, int width = 160}) async {
    final r = await run([
      '-ss', start.toStringAsFixed(3), '-t', dur.toStringAsFixed(3), '-i', input, //
      '-vf', 'fps=$fps,scale=$width:-2,format=gray', '-f', 'rawvideo', out,
    ], collectLogs: false);
    return r.ok;
  }

  /// silencedetect → list of (start, end) silent ranges in source seconds.
  Future<List<(double, double)>> detectSilence(String input, {double noiseDb = -35, double minDur = 0.6}) async {
    final r = await run(['-i', input, '-af', 'silencedetect=n=${noiseDb}dB:d=$minDur', '-f', 'null', '-']);
    final starts = RegExp(r'silence_start: (-?[\d.]+)').allMatches(r.logs).map((m) => double.parse(m.group(1)!)).toList();
    final ends = RegExp(r'silence_end: ([\d.]+)').allMatches(r.logs).map((m) => double.parse(m.group(1)!)).toList();
    final out = <(double, double)>[];
    for (var i = 0; i < starts.length; i++) {
      out.add((starts[i] < 0 ? 0 : starts[i], i < ends.length ? ends[i] : double.infinity));
    }
    return out;
  }

  /// Scene-change timestamps (seconds), used for "best moments".
  Future<List<double>> detectScenes(String input, {double threshold = 0.3}) async {
    final r = await run(['-i', input, '-vf', "scale=320:-2,select='gt(scene,$threshold)',showinfo", '-an', '-f', 'null', '-']);
    return RegExp(r'pts_time:([\d.]+)').allMatches(r.logs).map((m) => double.parse(m.group(1)!)).toList();
  }

  /// Short audio chunk as 16 kHz mono 16-bit PCM WAV (for speech recognition).
  Future<bool> speechChunk(String input, double start, double dur, String out) async {
    final r = await run([
      '-ss', start.toStringAsFixed(3), '-t', dur.toStringAsFixed(3), '-i', input, //
      '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', out,
    ], collectLogs: false);
    return r.ok;
  }

  /// Converts any audio (e.g. TTS output) to AAC.
  Future<bool> toAac(String input, String out) async {
    final r = await run(['-i', input, '-vn', '-c:a', 'aac', '-b:a', '192k', out], collectLogs: false);
    return r.ok;
  }
}
