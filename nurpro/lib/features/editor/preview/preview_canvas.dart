// The editor's live preview: background, main clips (with crop, rotation,
// flips, look, mask, in/out animations, transition cross-fades), timeline
// effects and free-transform overlays with direct-manipulation gestures.
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import '../../../core/theme/app_theme.dart';
import '../../../data/catalogs/animations.dart';
import '../../../data/catalogs/effects.dart';
import '../../../data/models/project.dart';
import '../../../services/export/composition_builder.dart';
import '../../../services/export/overlay_renderer.dart';
import '../../../services/media/look.dart';
import '../editor_controller.dart';
import '../playback.dart';
import 'effect_preview.dart';

class PreviewCanvas extends StatelessWidget {
  const PreviewCanvas({
    super.key,
    required this.editor,
    required this.engine,
    this.onEditText,
    this.onRegionSelected,
    this.interactive = true,
  });

  final EditorController editor;
  final PlaybackEngine engine;
  final void Function(OverlayItem)? onEditText;
  final void Function(NBox)? onRegionSelected;
  final bool interactive;

  Project get p => editor.project;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: AspectRatio(
        aspectRatio: p.ratio.value,
        child: LayoutBuilder(builder: (context, cons) {
          final size = Size(cons.maxWidth, cons.maxHeight);
          final t = editor.time;
          Widget base = Stack(fit: StackFit.expand, children: [
            _background(size),
            ..._mainClips(size, t),
          ]);
          for (final e in p.effects) {
            if (t >= e.start && t < e.end && EffectCatalog.byId(e.effectId) != null) {
              base = EffectPreview.wrap(e.effectId, e.intensity, t - e.start, base);
            }
          }
          final overlays = p.overlays.where((o) => t >= o.start && t < o.end).toList()
            ..sort((a, b) => a.layer.compareTo(b.layer));
          return ClipRect(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: interactive ? () => editor.select(Selection.none) : null,
              child: Stack(fit: StackFit.expand, children: [
                base,
                for (final o in overlays)
                  _OverlayView(
                    key: ValueKey(o.id),
                    item: o,
                    editor: editor,
                    engine: engine,
                    canvas: size,
                    interactive: interactive,
                    onEditText: onEditText,
                  ),
                if (editor.regionMode != null && onRegionSelected != null)
                  _RegionSelector(size: size, onDone: onRegionSelected!),
              ]),
            ),
          );
        }),
      ),
    );
  }

  Widget _background(Size size) {
    final b = p.background;
    switch (b.type) {
      case BackgroundType.color:
        return ColoredBox(color: Color(b.color));
      case BackgroundType.image:
        if (b.imagePath == null) return ColoredBox(color: Color(b.color));
        return Image.file(File(b.imagePath!), fit: BoxFit.cover, gaplessPlayback: true);
      case BackgroundType.blur:
        final i = p.clipIndexAt(editor.time);
        if (i < 0) return const ColoredBox(color: Colors.black);
        final c = p.clips[i];
        final sigma = b.blur * size.width / 400;
        return ClipRect(
          child: ImageFiltered(
            imageFilter: ui.ImageFilter.blur(sigmaX: sigma, sigmaY: sigma, tileMode: TileMode.clamp),
            child: FittedBox(
              fit: BoxFit.cover,
              clipBehavior: Clip.hardEdge,
              child: SizedBox(
                width: CompositionBuilder.displaySize(c).$1,
                height: CompositionBuilder.displaySize(c).$2,
                child: MediaView(clip: c, engine: engine),
              ),
            ),
          ),
        );
    }
  }

  List<Widget> _mainClips(Size size, double t) {
    final out = <Widget>[];
    final starts = p.clipStarts();
    for (var i = 0; i < p.clips.length; i++) {
      final c = p.clips[i];
      final s = starts[i], e = s + c.duration;
      if (t < s || t >= e) continue;
      final local = t - s;
      var opacity = 1.0;
      // Incoming clip during a transition from the previous clip: cross-fade.
      if (i > 0 && p.clips[i - 1].transition != null) {
        final d = p.transitionOverlap(i - 1);
        if (local < d) opacity = (local / d).clamp(0.0, 1.0);
      }
      out.add(Opacity(opacity: opacity, child: _mainClip(c, size, local)));
    }
    return out;
  }

  Widget _mainClip(MediaClip c, Size size, double local) {
    final (dw, dh) = CompositionBuilder.displaySize(c);
    final s = math.min(size.width / dw, size.height / dh);
    final fw = dw * s, fh = dh * s;
    Widget w = SizedBox(width: fw, height: fh, child: MediaView(clip: c, engine: engine));
    if (c.mask != null) {
      w = ClipPath(clipper: _MaskClipper(c.mask!), child: w);
    }
    // In/out animations (export: fade from/to black + zoom).
    var fade = 1.0, zoom = 1.0;
    final ia = AnimationCatalog.byId(c.animIn?.id);
    if (ia != null && c.animIn != null) {
      final d = c.animIn!.duration.clamp(0.1, c.duration / 2);
      final q = (local / d).clamp(0.0, 1.0);
      fade *= q;
      if (ia.scale != 1) zoom *= 1 + 0.25 * (1 - q);
    }
    final oa = AnimationCatalog.byId(c.animOut?.id);
    if (oa != null && c.animOut != null) {
      final d = c.animOut!.duration.clamp(0.1, c.duration / 2);
      final q = ((local - (c.duration - d)) / d).clamp(0.0, 1.0);
      fade *= 1 - q;
      if (oa.scale != 1) zoom *= 1 + 0.25 * q;
    }
    return Stack(fit: StackFit.expand, children: [
      Center(child: Transform.scale(scale: zoom, child: w)),
      if (fade < 1) IgnorePointer(child: ColoredBox(color: Colors.black.withValues(alpha: 1 - fade))),
    ]);
  }
}

/// Renders one media clip (video frame or photo) with crop, rotation, flips and look.
class MediaView extends StatelessWidget {
  const MediaView({super.key, required this.clip, required this.engine});
  final MediaClip clip;
  final PlaybackEngine engine;

  @override
  Widget build(BuildContext context) {
    final c = clip;
    Widget media;
    if (c.isImage) {
      media = Image.file(File(c.path), fit: BoxFit.fill, gaplessPlayback: true, filterQuality: FilterQuality.medium);
    } else {
      final ctrl = engine.videoFor(c);
      media = ctrl == null
          ? const ColoredBox(color: Color(0xFF111118))
          : ValueListenableBuilder<VideoPlayerValue>(
              valueListenable: ctrl,
              builder: (_, v, __) => VideoPlayer(ctrl),
            );
    }
    // Crop: show only the crop window of the (unrotated) frame.
    if (c.crop != null) {
      final r = c.crop!;
      media = ClipRect(
        child: LayoutBuilder(builder: (_, cons) {
          // cons is the cropped, pre-rotation box (RotatedBox swaps constraints for us).
          final bw = cons.maxWidth, bh = cons.maxHeight;
          final fullW = bw / r.w, fullH = bh / r.h;
          return OverflowBox(
            alignment: Alignment.topLeft,
            maxWidth: double.infinity,
            maxHeight: double.infinity,
            child: Transform.translate(
              offset: Offset(-r.x * fullW, -r.y * fullH),
              child: SizedBox(width: fullW, height: fullH, child: media),
            ),
          );
        }),
      );
    }
    if (c.rotation % 360 != 0) media = RotatedBox(quarterTurns: (c.rotation ~/ 90) % 4, child: media);
    if (c.flipH || c.flipV) {
      media = Transform(
        alignment: Alignment.center,
        transform: Matrix4.diagonal3Values(c.flipH ? -1 : 1, c.flipV ? -1 : 1, 1),
        child: media,
      );
    }
    final look = Look.ofClip(c);
    if (!look.isNeutral) {
      media = ColorFiltered(colorFilter: ColorFilter.matrix(look.toMatrix()), child: media);
      if (look.vignette > 0) {
        media = Stack(fit: StackFit.expand, children: [media, VignetteOverlay(amount: look.vignette)]);
      }
    }
    if (c.chroma != null) {
      media = ColorFiltered(colorFilter: ColorFilter.matrix(chromaMatrix(c.chroma!)), child: media);
    }
    return media;
  }

  /// Linear alpha approximation of a chroma key for real-time preview.
  static List<double> chromaMatrix(ChromaKey k) {
    final rgb = [(k.color >> 16) & 255, (k.color >> 8) & 255, k.color & 255];
    var d = 0;
    for (var i = 1; i < 3; i++) {
      if (rgb[i] > rgb[d]) d = i;
    }
    final m = 0.5 + k.similarity * 6;
    final w = List<double>.generate(3, (i) => i == d ? -2 * m : m);
    return [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, w[0], w[1], w[2], 1, 0];
  }
}

class _MaskClipper extends CustomClipper<Path> {
  _MaskClipper(this.mask);
  final MaskData mask;
  @override
  Path getClip(Size size) {
    final shape = MaskRenderer.path(mask, size);
    if (!mask.invert) return shape;
    return Path.combine(PathOperation.difference, Path()..addRect(Offset.zero & size), shape);
  }

  @override
  bool shouldReclip(_MaskClipper old) => true;
}

// ---------------------------------------------------------------------------
// Overlays
// ---------------------------------------------------------------------------

class _OverlayView extends StatefulWidget {
  const _OverlayView({
    super.key,
    required this.item,
    required this.editor,
    required this.engine,
    required this.canvas,
    required this.interactive,
    this.onEditText,
  });
  final OverlayItem item;
  final EditorController editor;
  final PlaybackEngine engine;
  final Size canvas;
  final bool interactive;
  final void Function(OverlayItem)? onEditText;

  @override
  State<_OverlayView> createState() => _OverlayViewState();
}

class _OverlayViewState extends State<_OverlayView> {
  Keyframe? _start;
  double _startScale = 1, _startRot = 0;
  // Corner handle drag: vector from the overlay centre to the finger.
  Offset _handle0 = Offset.zero, _handle = Offset.zero;

  OverlayItem get o => widget.item;

  Size _baseSize() {
    final w = widget.canvas.width;
    switch (o.kind) {
      case OverlayKind.text:
        return TextRenderer.measure(o.text!, w / 1080);
      case OverlayKind.sticker:
        if (o.emoji != null) return Size.square(w * OverlaySizing.emojiSize);
        return Size(w * OverlaySizing.imageStickerWidth, w * OverlaySizing.imageStickerWidth);
      case OverlayKind.pip:
        final (dw, dh) = CompositionBuilder.displaySize(o.clip!);
        final pw = w * OverlaySizing.pipWidth;
        return Size(pw, pw * dh / dw);
      case OverlayKind.doodle:
        return widget.canvas;
    }
  }

  Widget _content(Size s) {
    switch (o.kind) {
      case OverlayKind.text:
        final k = widget.canvas.width / 1080;
        return CustomPaint(size: s, painter: _TextPainter(o.text!, k));
      case OverlayKind.sticker:
        if (o.emoji != null) return CustomPaint(size: s, painter: _EmojiPainter(o.emoji!));
        return Image.file(File(o.imagePath!), width: s.width, fit: BoxFit.contain, gaplessPlayback: true);
      case OverlayKind.pip:
        Widget w = SizedBox.fromSize(size: s, child: MediaView(clip: o.clip!, engine: widget.engine));
        if (o.clip!.mask != null) w = ClipPath(clipper: _MaskClipper(o.clip!.mask!), child: w);
        return w;
      case OverlayKind.doodle:
        return Image.file(File(o.imagePath!), width: s.width, height: s.height, fit: BoxFit.fill, gaplessPlayback: true);
    }
  }

  /// One-finger resize/rotate handle on the bottom-right corner of the selection.
  Widget _resizeHandle(OverlayItem o, double cx, double cy, Size size, double scale, double angle) {
    final ed = widget.editor;
    const r = 14.0;
    final corner = Offset(size.width * scale / 2, size.height * scale / 2);
    final rc = Offset(
      corner.dx * math.cos(angle) - corner.dy * math.sin(angle),
      corner.dx * math.sin(angle) + corner.dy * math.cos(angle),
    );
    return Positioned(
      left: cx + rc.dx - r,
      top: cy + rc.dy - r,
      width: r * 2,
      height: r * 2,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onPanStart: (_) {
          _start = ed.overlayTransformNow(o).copy();
          _startScale = _start!.scale;
          _startRot = _start!.rotation;
          _handle0 = rc;
          _handle = rc;
        },
        onPanUpdate: (d) {
          if (_start == null || _handle0.distance < 1) return;
          _handle += d.delta;
          final nk = ed.overlayTransformNow(o).copy()
            ..scale = (_startScale * _handle.distance / _handle0.distance).clamp(0.1, 8.0)
            ..rotation = _startRot + (_handle.direction - _handle0.direction) * 180 / math.pi;
          ed.setOverlayTransform(o, nk);
        },
        onPanEnd: (_) {
          _start = null;
          ed.endEdit();
        },
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            shape: BoxShape.circle,
            boxShadow: const [BoxShadow(color: Colors.black54, blurRadius: 4)],
          ),
          child: const Icon(Icons.open_in_full, size: 16, color: Colors.black87),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ed = widget.editor;
    final lt = ed.time - o.start;
    final k = o.transformAt(lt.clamp(0, o.duration));
    final m = AnimationCatalog.evaluate(inA: o.animIn, outA: o.animOut, loopA: o.animLoop, lt: lt, dur: o.duration);
    final size = _baseSize();
    final cw = widget.canvas.width, ch = widget.canvas.height;
    final cx = (k.x + m.dx) * cw, cy = (k.y + m.dy) * ch;
    final scale = k.scale * m.scale;
    final selected = ed.selection.kind == SelKind.overlay && ed.selection.id == o.id;

    Widget child = _content(size);
    if (selected && widget.interactive) {
      child = DecoratedBox(
        position: DecorationPosition.foreground,
        decoration: BoxDecoration(border: Border.all(color: Colors.white, width: 1.5 / scale.clamp(.2, 5))),
        child: child,
      );
    }
    child = Opacity(opacity: (k.opacity * m.alpha).clamp(0.0, 1.0), child: child);

    final positioned = Positioned(
      left: cx - size.width / 2,
      top: cy - size.height / 2,
      width: size.width,
      height: size.height,
      child: Transform.rotate(
        angle: (k.rotation + m.rot) * math.pi / 180,
        child: Transform.scale(scale: scale, child: child),
      ),
    );
    if (!widget.interactive) return Stack(children: [positioned]);

    return Stack(children: [
      Positioned(
        left: cx - size.width * scale / 2,
        top: cy - size.height * scale / 2,
        width: math.max(40, size.width * scale),
        height: math.max(40, size.height * scale),
        child: GestureDetector(
          behavior: HitTestBehavior.translucent,
          onTap: () => ed.select(Selection(SelKind.overlay, o.id)),
          onDoubleTap: o.kind == OverlayKind.text ? () => widget.onEditText?.call(o) : null,
          onScaleStart: (d) {
            if (!selected) ed.select(Selection(SelKind.overlay, o.id));
            _start = ed.overlayTransformNow(o).copy();
            _startScale = _start!.scale;
            _startRot = _start!.rotation;
          },
          onScaleUpdate: (d) {
            final s0 = _start;
            if (s0 == null) return;
            final nk = ed.overlayTransformNow(o).copy();
            nk
              ..x = (nk.x + d.focalPointDelta.dx / cw).clamp(-0.2, 1.2)
              ..y = (nk.y + d.focalPointDelta.dy / ch).clamp(-0.2, 1.2);
            if (d.pointerCount > 1) {
              nk
                ..scale = (_startScale * d.scale).clamp(0.1, 8.0)
                ..rotation = _startRot + d.rotation * 180 / math.pi;
            }
            ed.setOverlayTransform(o, nk);
          },
          onScaleEnd: (_) {
            _start = null;
            ed.endEdit();
          },
        ),
      ),
      IgnorePointer(child: Stack(children: [positioned])),
      if (selected) _resizeHandle(o, cx, cy, size, scale, (k.rotation + m.rot) * math.pi / 180),
    ]);
  }
}

class _TextPainter extends CustomPainter {
  _TextPainter(this.t, this.k);
  final TextData t;
  final double k;
  @override
  void paint(Canvas canvas, Size size) => TextRenderer.paint(canvas, t, k);
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}

class _EmojiPainter extends CustomPainter {
  _EmojiPainter(this.e);
  final String e;
  @override
  void paint(Canvas canvas, Size size) => TextRenderer.paintEmoji(canvas, e, size.width);
  @override
  bool shouldRepaint(_EmojiPainter old) => old.e != e;
}

// ---------------------------------------------------------------------------
// Region selection (motion tracking / object removal)
// ---------------------------------------------------------------------------

class _RegionSelector extends StatefulWidget {
  const _RegionSelector({required this.size, required this.onDone});
  final Size size;
  final void Function(NBox) onDone;
  @override
  State<_RegionSelector> createState() => _RegionSelectorState();
}

class _RegionSelectorState extends State<_RegionSelector> {
  late Rect r = Rect.fromCenter(
      center: widget.size.center(Offset.zero), width: widget.size.width * .35, height: widget.size.width * .35);

  @override
  Widget build(BuildContext context) {
    final s = widget.size;
    return Stack(children: [
      Positioned.fill(child: IgnorePointer(child: CustomPaint(painter: _DimPainter(r)))),
      Positioned.fromRect(
        rect: r,
        child: GestureDetector(
          onPanUpdate: (d) => setState(() => r = r.shift(d.delta)),
          child: Container(
            decoration: BoxDecoration(border: Border.all(color: NurColors.pink, width: 2)),
          ),
        ),
      ),
      Positioned(
        left: r.right - 14,
        top: r.bottom - 14,
        child: GestureDetector(
          onPanUpdate: (d) => setState(() {
            r = Rect.fromLTRB(r.left, r.top, math.max(r.left + 20, r.right + d.delta.dx), math.max(r.top + 20, r.bottom + d.delta.dy));
          }),
          child: Container(
            width: 28,
            height: 28,
            decoration: const BoxDecoration(color: NurColors.pink, shape: BoxShape.circle),
            child: const Icon(Icons.open_in_full, size: 14, color: Colors.white),
          ),
        ),
      ),
      Positioned(
        bottom: 8,
        right: 8,
        child: FloatingActionButton.small(
          backgroundColor: NurColors.purple,
          onPressed: () {
            final n = Rect.fromLTRB(
              r.left.clamp(0, s.width) / s.width,
              r.top.clamp(0, s.height) / s.height,
              r.right.clamp(0, s.width) / s.width,
              r.bottom.clamp(0, s.height) / s.height,
            );
            widget.onDone(NBox(n.left, n.top, n.width, n.height));
          },
          child: const Icon(Icons.check, color: Colors.white),
        ),
      ),
    ]);
  }
}

class _DimPainter extends CustomPainter {
  _DimPainter(this.r);
  final Rect r;
  @override
  void paint(Canvas canvas, Size size) {
    final p = Path.combine(PathOperation.difference, Path()..addRect(Offset.zero & size), Path()..addRect(r));
    canvas.drawPath(p, Paint()..color = Colors.black54);
  }

  @override
  bool shouldRepaint(_DimPainter old) => old.r != r;
}
