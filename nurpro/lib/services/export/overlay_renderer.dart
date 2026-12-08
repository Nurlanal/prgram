// Shared drawing code for text, emoji stickers and masks. The preview paints
// with exactly the same functions that the exporter uses to rasterize PNGs,
// so what you see is what you export.
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../../data/models/project.dart';
import 'composition_builder.dart';

class TextRenderer {
  TextRenderer._();

  static TextAlign _align(TextAlignX a) =>
      switch (a) { TextAlignX.left => TextAlign.left, TextAlignX.right => TextAlign.right, _ => TextAlign.center };

  /// [k] = canvas width / 1080.
  static TextPainter _painter(TextData t, double k, {Paint? foreground, bool withShadow = true}) {
    final style = TextStyle(
      fontFamily: t.fontFamily,
      fontSize: t.fontSize * k,
      fontWeight: t.bold ? FontWeight.w800 : FontWeight.w400,
      fontStyle: t.italic ? FontStyle.italic : FontStyle.normal,
      letterSpacing: t.letterSpacing * k,
      height: t.lineHeight,
      color: foreground == null ? Color(t.color) : null,
      foreground: foreground,
      shadows: withShadow && t.shadow
          ? [Shadow(color: Color(t.shadowColor), blurRadius: 12 * k, offset: Offset(3 * k, 3 * k))]
          : null,
    );
    return TextPainter(
      text: TextSpan(text: t.text.isEmpty ? ' ' : t.text, style: style),
      textAlign: _align(t.align),
      textDirection: TextDirection.ltr,
    )..layout(maxWidth: 1000 * k);
  }

  static double _pad(TextData t, double k) => (t.bgColor >> 24) != 0 ? t.fontSize * k * 0.35 : t.strokeWidth * k + 4 * k;

  static Size measure(TextData t, double k) {
    final p = _painter(t, k);
    final pad = _pad(t, k);
    return Size(p.width + pad * 2, p.height + pad * 2);
  }

  static void paint(Canvas canvas, TextData t, double k) {
    final size = measure(t, k);
    final pad = _pad(t, k);
    if ((t.bgColor >> 24) != 0) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(t.fontSize * k * 0.25)),
        Paint()..color = Color(t.bgColor),
      );
    }
    if (t.strokeWidth > 0) {
      final stroke = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = t.strokeWidth * k
        ..strokeJoin = StrokeJoin.round
        ..color = Color(t.strokeColor);
      _painter(t, k, foreground: stroke).paint(canvas, Offset(pad, pad));
    }
    _painter(t, k, withShadow: t.strokeWidth <= 0).paint(canvas, Offset(pad, pad));
  }

  static void paintEmoji(Canvas canvas, String emoji, double box) {
    final p = TextPainter(
      text: TextSpan(text: emoji, style: TextStyle(fontSize: box * 0.8)),
      textDirection: TextDirection.ltr,
    )..layout();
    p.paint(canvas, Offset((box - p.width) / 2, (box - p.height) / 2));
  }
}

class MaskRenderer {
  MaskRenderer._();

  /// Shape path in a [size] box (before invert/feather).
  static Path path(MaskData m, Size size) {
    final cx = m.cx * size.width, cy = m.cy * size.height;
    final r = m.size * math.min(size.width, size.height) / 2;
    Path p;
    switch (m.shape) {
      case MaskShape.linear:
        final big = (size.width + size.height) * 2;
        p = Path()..addRect(Rect.fromLTRB(-big, -big, big, 0));
      case MaskShape.circle:
        p = Path()..addOval(Rect.fromCircle(center: Offset.zero, radius: r));
      case MaskShape.rectangle:
        p = Path()..addRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: r * 2.2, height: r * 1.6), Radius.circular(r * 0.08)));
      case MaskShape.heart:
        final s = r / 1.1;
        p = Path()
          ..moveTo(0, s * 0.9)
          ..cubicTo(-s * 1.6, -s * 0.1, -s * 0.9, -s * 1.3, 0, -s * 0.45)
          ..cubicTo(s * 0.9, -s * 1.3, s * 1.6, -s * 0.1, 0, s * 0.9)
          ..close();
      case MaskShape.star:
        p = Path();
        for (var i = 0; i < 10; i++) {
          final rr = i.isEven ? r : r * 0.45;
          final a = -math.pi / 2 + i * math.pi / 5;
          final o = Offset(math.cos(a) * rr, math.sin(a) * rr);
          i == 0 ? p.moveTo(o.dx, o.dy) : p.lineTo(o.dx, o.dy);
        }
        p.close();
    }
    final m4 = Matrix4.identity()
      ..translateByDouble(cx, cy, 0, 1)
      ..rotateZ(m.rotation * math.pi / 180);
    return p.transform(m4.storage);
  }

  static void paint(Canvas canvas, MaskData m, Size size) {
    final bg = m.invert ? Colors.white : Colors.black;
    final fg = m.invert ? Colors.black : Colors.white;
    canvas.drawRect(Offset.zero & size, Paint()..color = bg);
    final sigma = m.feather * math.min(size.width, size.height) * 0.15;
    final paint = Paint()..color = fg;
    if (sigma > 0.5) paint.maskFilter = MaskFilter.blur(BlurStyle.normal, sigma);
    canvas.drawPath(path(m, size), paint);
  }
}

/// Renders pictures to PNG files.
class Rasterizer {
  Rasterizer._();

  static Future<void> _toPng(int w, int h, void Function(Canvas) draw, String out) async {
    final rec = ui.PictureRecorder();
    final c = Canvas(rec);
    draw(c);
    final img = await rec.endRecording().toImage(math.max(1, w), math.max(1, h));
    final bytes = await img.toByteData(format: ui.ImageByteFormat.png);
    img.dispose();
    await File(out).writeAsBytes(bytes!.buffer.asUint8List());
  }

  static Future<void> text(TextData t, double canvasW, String out) async {
    final k = canvasW / 1080;
    final s = TextRenderer.measure(t, k);
    await _toPng(s.width.ceil(), s.height.ceil(), (c) => TextRenderer.paint(c, t, k), out);
  }

  static Future<void> emoji(String e, double canvasW, String out) async {
    final box = canvasW * OverlaySizing.emojiSize;
    await _toPng(box.ceil(), box.ceil(), (c) => TextRenderer.paintEmoji(c, e, box), out);
  }

  static Future<void> mask(MaskRequest r) =>
      _toPng(r.width, r.height, (c) => MaskRenderer.paint(c, r.mask, Size(r.width.toDouble(), r.height.toDouble())), r.path);

  /// "Nurpro" watermark for the free tier.
  static Future<void> watermark(String out) async {
    const w = 520.0, h = 130.0;
    await _toPng(w.toInt(), h.toInt(), (c) {
      final rr = RRect.fromRectAndRadius(const Rect.fromLTWH(0, 0, w, h), const Radius.circular(34));
      c.drawRRect(rr, Paint()..color = const Color(0x66000000));
      final shader = const LinearGradient(colors: [Color(0xFF7B2FF7), Color(0xFFF107A3)])
          .createShader(const Rect.fromLTWH(0, 0, h, h));
      c.drawCircle(const Offset(h / 2, h / 2), h * 0.32, Paint()..shader = shader);
      final play = Path()
        ..moveTo(h * 0.43, h * 0.34)
        ..lineTo(h * 0.68, h / 2)
        ..lineTo(h * 0.43, h * 0.66)
        ..close();
      c.drawPath(play, Paint()..color = Colors.white);
      final tp = TextPainter(
        text: const TextSpan(
            text: 'Nurpro', style: TextStyle(color: Colors.white, fontSize: 72, fontWeight: FontWeight.w900)),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(c, Offset(h + 6, (h - tp.height) / 2));
    }, out);
  }
}
