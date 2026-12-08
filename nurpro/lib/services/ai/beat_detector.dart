// Music beat detection (Auto Beat). Audio is decoded by FFmpeg to mono
// float32 PCM; we compute an energy-flux onset envelope, pick peaks above an
// adaptive threshold and keep them on a tempo-consistent grid.
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';

class BeatDetector {
  /// Returns beat times (seconds) from raw f32le mono PCM at [rate] Hz.
  static List<double> detect(Float32List pcm, int rate, {double minInterval = 0.25}) {
    const win = 1024, hop = 512;
    if (pcm.length < win * 4) return [];
    final frames = (pcm.length - win) ~/ hop;
    final energy = Float64List(frames);
    for (var f = 0; f < frames; f++) {
      var e = 0.0;
      final o = f * hop;
      for (var i = 0; i < win; i++) {
        final s = pcm[o + i];
        e += s * s;
      }
      energy[f] = math.log(1e-9 + e);
    }
    // Positive energy flux = onset strength.
    final flux = Float64List(frames);
    for (var f = 1; f < frames; f++) {
      flux[f] = math.max(0, energy[f] - energy[f - 1]);
    }
    // Adaptive threshold: local mean + k*std over ±0.5s.
    final half = (0.5 * rate / hop).round();
    final beats = <double>[];
    var last = -1e9;
    for (var f = 1; f < frames - 1; f++) {
      final a = math.max(0, f - half), b = math.min(frames, f + half);
      var mean = 0.0;
      for (var i = a; i < b; i++) {
        mean += flux[i];
      }
      mean /= (b - a);
      var v = 0.0;
      for (var i = a; i < b; i++) {
        v += (flux[i] - mean) * (flux[i] - mean);
      }
      final std = math.sqrt(v / (b - a));
      final isPeak = flux[f] > flux[f - 1] && flux[f] >= flux[f + 1];
      final t = f * hop / rate;
      if (isPeak && flux[f] > mean + 1.2 * std && t - last >= minInterval) {
        beats.add(t);
        last = t;
      }
    }
    return beats;
  }

  static Future<List<double>> fromFile(String pcmPath, int rate) async {
    final bytes = await File(pcmPath).readAsBytes();
    final pcm = bytes.buffer.asFloat32List(0, bytes.lengthInBytes ~/ 4);
    return detect(pcm, rate);
  }
}
