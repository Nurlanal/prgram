// Real-time approximations of the export effects for the preview.
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

class EffectPreview {
  EffectPreview._();

  static Widget wrap(String id, double k, double t, Widget child) {
    switch (id) {
      case 'blur_soft':
      case 'blur_focus':
      case 'glass_frost':
      case 'lens_tilt':
        final s = id == 'glass_frost' ? 3 + k * 6 : (id == 'lens_tilt' ? 1 + 3 * k : 2 + k * 14);
        return Stack(fit: StackFit.expand, children: [
          ImageFiltered(imageFilter: ui.ImageFilter.blur(sigmaX: s, sigmaY: s), child: child),
          if (id == 'glass_frost') const _Noise(amount: .12, seed: 0),
          if (id == 'blur_focus') const _Vignette(strength: .7),
        ]);
      case 'blur_motion':
        return ImageFiltered(imageFilter: ui.ImageFilter.blur(sigmaX: 4 + 8 * k, sigmaY: 0.5), child: child);
      case 'shake':
      case 'shake_hard':
        final a = (id == 'shake' ? 6 : 14) * (0.5 + k);
        final dx = a * math.sin(t * 47), dy = a * math.cos(t * 53);
        return ClipRect(
          child: Transform.scale(scale: 1.08, child: Transform.translate(offset: Offset(dx, dy), child: child)),
        );
      case 'dizzy':
        return ClipRect(child: Transform.scale(scale: 1.2, child: Transform.rotate(angle: (0.03 + 0.1 * k) * math.sin(t * 5), child: child)));
      case 'dizzy_spin':
        return ClipRect(child: Transform.scale(scale: 1.4, child: Transform.rotate(angle: t * (0.5 + 2 * k), child: child)));
      case 'space_zoom':
      case 'fisheye':
      case 'space_warp':
        return ClipRect(child: Stack(fit: StackFit.expand, children: [
          Transform.scale(scale: 1.08 + 0.15 * k, child: child),
          if (id == 'space_zoom') Opacity(opacity: .35, child: Transform.scale(scale: 1.14 + 0.15 * k, child: ColorFiltered(colorFilter: _tint(Colors.red), child: child))),
        ]));
      case 'pinch':
        return ClipRect(child: Transform.scale(scale: 0.92, child: child));
      case 'glitter':
      case 'stars':
        return Stack(fit: StackFit.expand, children: [child, _Noise(amount: .2 + .4 * k, seed: (t * 24).floor(), sparkle: true)]);
      case 'glitch':
      case 'glass_prism':
        final off = (id == 'glitch' ? 6 + 20 * k : 4 + 12 * k) * (0.6 + 0.4 * math.sin(t * 30).abs());
        return ClipRect(
          child: Stack(fit: StackFit.expand, children: [
            child,
            Opacity(opacity: .45, child: Transform.translate(offset: Offset(off, 0), child: ColorFiltered(colorFilter: _tint(Colors.red), child: child))),
            Opacity(opacity: .45, child: Transform.translate(offset: Offset(-off, 0), child: ColorFiltered(colorFilter: _tint(Colors.cyan), child: child))),
          ]),
        );
      case 'scanlines':
      case 'grid':
        return Stack(fit: StackFit.expand, children: [child, CustomPaint(painter: _Lines(grid: id == 'grid', k: k))]);
      case 'paper':
      case 'sketch':
        return ColorFiltered(colorFilter: const ColorFilter.matrix(_sketch), child: child);
      case 'vhs':
      case 'film8':
        return Stack(fit: StackFit.expand, children: [
          ColorFiltered(colorFilter: const ColorFilter.matrix(_sepia), child: child),
          _Noise(amount: .1 + .2 * k, seed: (t * 24).floor()),
          CustomPaint(painter: _Lines(grid: false, k: .3)),
          const _Vignette(strength: .6),
        ]);
      case 'pixel':
        return ColorFiltered(colorFilter: const ColorFilter.matrix(_poster), child: child);
      case 'lens_vignette':
        return Stack(fit: StackFit.expand, children: [child, _Vignette(strength: .6 + .4 * k)]);
      case 'flare':
        return Stack(fit: StackFit.expand, children: [
          child,
          IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: RadialGradient(
                  center: Alignment(-0.8 + 0.3 * math.sin(t), -0.8),
                  radius: 1.2,
                  colors: [Colors.orange.withValues(alpha: .35 + .35 * k), Colors.transparent],
                ),
              ),
            ),
          ),
        ]);
      case 'flash':
        return Stack(fit: StackFit.expand, children: [
          child,
          IgnorePointer(child: ColoredBox(color: Colors.white.withValues(alpha: ((0.15 + 0.35 * k) * math.sin(t * 8).abs()).clamp(0.0, 1.0)))),
        ]);
    }
    return child;
  }

  static ColorFilter _tint(Color c) => ColorFilter.mode(c, BlendMode.modulate);

  static const _sepia = <double>[.393, .769, .189, 0, 0, .349, .686, .168, 0, 0, .272, .534, .131, 0, 0, 0, 0, 0, 1, 0];
  static const _sketch = <double>[-1.5, -1.5, -1.5, 0, 600, -1.5, -1.5, -1.5, 0, 600, -1.5, -1.5, -1.5, 0, 600, 0, 0, 0, 1, 0];
  static const _poster = <double>[1.4, 0, 0, 0, -30, 0, 1.4, 0, 0, -30, 0, 0, 1.4, 0, -30, 0, 0, 0, 1, 0];
}

class _Vignette extends StatelessWidget {
  const _Vignette({required this.strength});
  final double strength;
  @override
  Widget build(BuildContext context) => IgnorePointer(
        child: DecoratedBox(
          decoration: BoxDecoration(
            gradient: RadialGradient(
              radius: 0.95,
              colors: [Colors.transparent, Colors.black.withValues(alpha: strength.clamp(0.0, 1.0))],
              stops: const [0.55, 1],
            ),
          ),
        ),
      );
}

/// Vignette overlay used by the Look "vignette" adjustment.
class VignetteOverlay extends StatelessWidget {
  const VignetteOverlay({super.key, required this.amount});
  final double amount;
  @override
  Widget build(BuildContext context) => _Vignette(strength: amount);
}

class _Noise extends StatelessWidget {
  const _Noise({required this.amount, required this.seed, this.sparkle = false});
  final double amount;
  final int seed;
  final bool sparkle;
  @override
  Widget build(BuildContext context) =>
      IgnorePointer(child: CustomPaint(painter: _NoisePainter(amount, seed, sparkle), size: Size.infinite));
}

class _NoisePainter extends CustomPainter {
  _NoisePainter(this.amount, this.seed, this.sparkle);
  final double amount;
  final int seed;
  final bool sparkle;
  @override
  void paint(Canvas canvas, Size size) {
    final r = math.Random(seed);
    final n = (size.width * size.height / 400 * amount).round().clamp(0, 3000);
    final paint = Paint();
    for (var i = 0; i < n; i++) {
      final o = Offset(r.nextDouble() * size.width, r.nextDouble() * size.height);
      if (sparkle) {
        paint.color = Colors.white.withValues(alpha: r.nextDouble());
        canvas.drawCircle(o, r.nextDouble() * 1.8, paint);
      } else {
        final v = r.nextInt(255);
        paint.color = Color.fromARGB(40, v, v, v);
        canvas.drawRect(Rect.fromLTWH(o.dx, o.dy, 1.5, 1.5), paint);
      }
    }
  }

  @override
  bool shouldRepaint(_NoisePainter old) => old.seed != seed || old.amount != amount;
}

class _Lines extends CustomPainter {
  _Lines({required this.grid, required this.k});
  final bool grid;
  final double k;
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = (grid ? Colors.white : Colors.black).withValues(alpha: grid ? .15 + .4 * k : .25 + .5 * k);
    if (grid) {
      final step = size.width / 8;
      p.strokeWidth = 1;
      for (var x = 0.0; x < size.width; x += step) {
        canvas.drawLine(Offset(x, 0), Offset(x, size.height), p);
      }
      for (var y = 0.0; y < size.height; y += step) {
        canvas.drawLine(Offset(0, y), Offset(size.width, y), p);
      }
    } else {
      for (var y = 0.0; y < size.height; y += 3) {
        canvas.drawRect(Rect.fromLTWH(0, y, size.width, 1), p);
      }
    }
  }

  @override
  bool shouldRepaint(_Lines old) => old.k != k;
}
