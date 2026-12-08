// Motion tracking: follows a user-selected box through the clip using
// block matching (sum of absolute differences) on small grayscale frames that
// FFmpeg extracts. The result is a list of keyframes that a text/sticker can
// follow. Runs in a background isolate.
import 'dart:io';
import 'dart:isolate';
import 'dart:typed_data';

class TrackPoint {
  TrackPoint(this.time, this.cx, this.cy);
  final double time; // seconds from start of the analysed range
  final double cx, cy; // normalized centre
}

class MotionTracker {
  /// [raw] = concatenated gray frames (w×h each), [box] normalized (x, y, w, h) on frame 0.
  static List<TrackPoint> track(Uint8List raw, int w, int h, int fps, (double, double, double, double) box) {
    final frameSize = w * h;
    final n = raw.length ~/ frameSize;
    if (n == 0) return [];
    var bw = (box.$3 * w).round().clamp(6, w);
    var bh = (box.$4 * h).round().clamp(6, h);
    var x = (box.$1 * w).round().clamp(0, w - bw);
    var y = (box.$2 * h).round().clamp(0, h - bh);
    // Template from first frame (updated slowly to adapt to appearance changes).
    var tpl = _crop(raw, 0, w, x, y, bw, bh);
    final out = <TrackPoint>[TrackPoint(0, (x + bw / 2) / w, (y + bh / 2) / h)];
    const search = 12;
    for (var f = 1; f < n; f++) {
      final base = f * frameSize;
      var best = 1 << 62, bx = x, by = y;
      for (var dy = -search; dy <= search; dy += 1) {
        final ny = y + dy;
        if (ny < 0 || ny + bh > h) continue;
        for (var dx = -search; dx <= search; dx += 1) {
          final nx = x + dx;
          if (nx < 0 || nx + bw > w) continue;
          var sad = 0;
          // Subsample every 2nd pixel for speed.
          for (var j = 0; j < bh && sad < best; j += 2) {
            final row = base + (ny + j) * w + nx;
            final trow = j * bw;
            for (var i = 0; i < bw; i += 2) {
              final d = raw[row + i] - tpl[trow + i];
              sad += d < 0 ? -d : d;
            }
          }
          if (sad < best) {
            best = sad;
            bx = nx;
            by = ny;
          }
        }
      }
      x = bx;
      y = by;
      // Blend template 80/20 with current patch.
      final cur = _crop(raw, base, w, x, y, bw, bh);
      for (var i = 0; i < tpl.length; i++) {
        tpl[i] = (tpl[i] * 0.8 + cur[i] * 0.2).round();
      }
      out.add(TrackPoint(f / fps, (x + bw / 2) / w, (y + bh / 2) / h));
    }
    return out;
  }

  static Uint8List _crop(Uint8List raw, int base, int w, int x, int y, int bw, int bh) {
    final t = Uint8List(bw * bh);
    for (var j = 0; j < bh; j++) {
      t.setRange(j * bw, j * bw + bw, raw, base + (y + j) * w + x);
    }
    return t;
  }

  static Future<List<TrackPoint>> trackFile(String rawPath, int w, int h, int fps, (double, double, double, double) box) {
    return Isolate.run(() {
      final raw = File(rawPath).readAsBytesSync();
      return track(raw, w, h, fps, box);
    });
  }
}
