// "Look" = filter preset + manual adjustments + HSL, expressed once and
// translated both to a Flutter ColorFilter matrix (real-time preview) and to an
// FFmpeg filter chain (export). Keeping one source of truth keeps preview and
// export visually close.
import 'dart:math' as math;

import '../../data/catalogs/filters.dart';
import '../../data/models/project.dart';

class Look {
  Look({
    this.brightness = 0,
    this.contrast = 0,
    this.saturation = 0,
    this.warmth = 0,
    this.tint = 0,
    this.fade = 0,
    this.sepia = 0,
    this.mono = false,
    this.sharpness = 0,
    this.vignette = 0,
    Map<String, HslValue>? hsl,
  }) : hsl = hsl ?? const {};

  // All in -1..1 (sharpness, vignette, fade, sepia in 0..1).
  final double brightness, contrast, saturation, warmth, tint, fade, sepia, sharpness, vignette;
  final bool mono;
  final Map<String, HslValue> hsl;

  /// Combines a clip's filter preset (scaled by intensity) with its adjustments.
  factory Look.ofClip(MediaClip c) {
    final f = FilterCatalog.byId(c.filterId);
    final k = c.filterIntensity;
    final a = c.adjust;
    double cl(double v) => v.clamp(-1.0, 1.0);
    return Look(
      brightness: cl((f?.brightness ?? 0) * k + a.brightness / 100),
      contrast: cl((f?.contrast ?? 0) * k + a.contrast / 100),
      saturation: cl((f?.saturation ?? 0) * k + a.saturation / 100),
      warmth: cl((f?.warmth ?? 0) * k + a.warmth / 100),
      tint: cl((f?.tint ?? 0) * k),
      fade: ((f?.fade ?? 0) * k).clamp(0.0, 1.0),
      sepia: ((f?.sepia ?? 0) * k).clamp(0.0, 1.0),
      mono: (f?.mono ?? false) && k > 0.5,
      sharpness: (a.sharpness / 100).clamp(0.0, 1.0),
      vignette: (a.vignette / 100 + (f?.vignette ?? 0) * k).clamp(0.0, 1.0),
      hsl: c.hsl,
    );
  }

  bool get isNeutral =>
      brightness == 0 &&
      contrast == 0 &&
      saturation == 0 &&
      warmth == 0 &&
      tint == 0 &&
      fade == 0 &&
      sepia == 0 &&
      !mono &&
      sharpness == 0 &&
      vignette == 0 &&
      hsl.values.every((h) => h.isNeutral);

  // ------------------------------------------------------------------ preview

  /// 4x5 color matrix for Flutter's ColorFilter.matrix (values in 0..255 space for offsets).
  List<double> toMatrix() {
    var m = _identity();
    // Brightness: add offset.
    final b = brightness * 0.3 * 255;
    m = _mul(m, [1, 0, 0, 0, b, 0, 1, 0, 0, b, 0, 0, 1, 0, b, 0, 0, 0, 1, 0]);
    // Contrast around mid grey.
    final c = 1 + contrast * 0.6;
    final t = 128 * (1 - c);
    m = _mul(m, [c, 0, 0, 0, t, 0, c, 0, 0, t, 0, 0, c, 0, t, 0, 0, 0, 1, 0]);
    // Saturation.
    final s = mono ? 0.0 : 1 + saturation;
    const lr = 0.2126, lg = 0.7152, lb = 0.0722;
    m = _mul(m, [
      lr * (1 - s) + s, lg * (1 - s), lb * (1 - s), 0, 0, //
      lr * (1 - s), lg * (1 - s) + s, lb * (1 - s), 0, 0,
      lr * (1 - s), lg * (1 - s), lb * (1 - s) + s, 0, 0,
      0, 0, 0, 1, 0,
    ]);
    // Warmth (+ = orange) and tint (+ = magenta).
    final w = warmth * 0.18, ti = tint * 0.12;
    m = _mul(m, [1 + w, 0, 0, 0, 0, 0, 1 - ti * .5, 0, 0, 0, 0, 0, 1 - w, 0, 0, 0, 0, 0, 1, 0]);
    if (ti != 0) m = _mul(m, [1 + ti, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1 + ti, 0, 0, 0, 0, 0, 1, 0]);
    // Sepia blend.
    if (sepia > 0) {
      final k = sepia;
      final sep = [
        .393, .769, .189, 0.0, 0.0, //
        .349, .686, .168, 0, 0,
        .272, .534, .131, 0, 0,
        0, 0, 0, 1, 0,
      ];
      final id = _identity();
      m = _mul(m, List.generate(20, (i) => id[i] * (1 - k) + sep[i] * k));
    }
    // Fade: lift blacks.
    if (fade > 0) {
      final f = fade * 0.25;
      final o = f * 255;
      m = _mul(m, [1 - f, 0, 0, 0, o, 0, 1 - f, 0, 0, o, 0, 0, 1 - f, 0, o, 0, 0, 0, 1, 0]);
    }
    return m;
  }

  static List<double> _identity() =>
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0].map((e) => e.toDouble()).toList();

  /// Matrix product b∘a (apply a first, then b) for 4x5 color matrices.
  static List<double> _mul(List<double> a, List<num> b) {
    final r = List<double>.filled(20, 0);
    for (var row = 0; row < 4; row++) {
      for (var col = 0; col < 5; col++) {
        var v = 0.0;
        for (var k = 0; k < 4; k++) {
          v += b[row * 5 + k] * a[k * 5 + col];
        }
        if (col == 4) v += b[row * 5 + 4];
        r[row * 5 + col] = v;
      }
    }
    return r;
  }

  // ------------------------------------------------------------------- export

  /// FFmpeg filters (comma separated, may be empty).
  String toFfmpeg() {
    final parts = <String>[];
    if (brightness != 0 || contrast != 0 || saturation != 0 || mono) {
      final sat = mono ? 0.0 : (1 + saturation).clamp(0.0, 3.0);
      parts.add('eq=brightness=${_f(brightness * 0.3)}:contrast=${_f(1 + contrast * 0.6)}:saturation=${_f(sat)}');
    }
    if (warmth != 0) {
      // colortemperature: lower = warmer. 6500K neutral.
      final temp = (6500 - warmth * 2500).round();
      parts.add('colortemperature=temperature=$temp:mix=${_f(math.min(1, warmth.abs() * 1.2))}');
    }
    if (tint != 0) {
      parts.add('colorbalance=rm=${_f(tint * .12)}:gm=${_f(-tint * .12)}:bm=${_f(tint * .12)}');
    }
    if (sepia > 0) {
      final k = sepia;
      String mix(double s, double id) => _f(id * (1 - k) + s * k);
      parts.add('colorchannelmixer='
          'rr=${mix(.393, 1)}:rg=${mix(.769, 0)}:rb=${mix(.189, 0)}:'
          'gr=${mix(.349, 0)}:gg=${mix(.686, 1)}:gb=${mix(.168, 0)}:'
          'br=${mix(.272, 0)}:bg=${mix(.534, 0)}:bb=${mix(.131, 1)}');
    }
    if (fade > 0) {
      final f = _f(fade * 0.25);
      parts.add('colorlevels=romin=$f:gomin=$f:bomin=$f');
    }
    for (final e in hsl.entries) {
      final v = e.value;
      if (v.isNeutral) continue;
      final color = switch (e.key) {
        'red' => 'r',
        'yellow' => 'y',
        'green' => 'g',
        'cyan' => 'c',
        'blue' => 'b',
        'magenta' => 'm',
        _ => 'a',
      };
      parts.add('huesaturation=hue=${_f(v.hue)}:saturation=${_f(v.saturation / 100)}'
          ':intensity=${_f(v.lightness / 200)}:colors=$color');
    }
    if (sharpness > 0) parts.add('unsharp=5:5:${_f(sharpness * 1.5)}:5:5:0');
    if (vignette > 0) parts.add('vignette=angle=${_f(0.2 + vignette * 0.6)}');
    return parts.join(',');
  }

  static String _f(double v) => v.toStringAsFixed(3);
}
