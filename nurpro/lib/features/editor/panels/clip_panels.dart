// Tool panels that edit a media clip (main track clip or PIP media).
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';

import '../../../core/l10n/app_strings.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/catalogs/animations.dart';
import '../../../data/catalogs/audio_catalog.dart';
import '../../../data/catalogs/effects.dart';
import '../../../data/catalogs/filters.dart';
import '../../../data/models/project.dart';
import '../../../services/media/ffmpeg_service.dart';
import '../../../services/media/look.dart';
import '../../../services/media/thumbnail_cache.dart';
import '../editor_controller.dart';
import 'common.dart';

// ------------------------------------------------------------------- Speed

const _curvePresets = <String, List<double>>{
  'Montage': [1, 3, 0.5, 3, 1],
  'Hero': [2, 2, 0.3, 2, 2],
  'Bullet': [1, 0.3, 0.2, 0.3, 1],
  'Jump cut': [0.5, 5, 0.5, 5, 0.5],
  'Flash in': [5, 3, 1, 1, 1],
  'Flash out': [1, 1, 1, 3, 5],
};

void openSpeed(BuildContext context, EditorController ed) {
  final c = ed.targetClip;
  if (c == null) return toast(context, tr('selectClipFirst'));
  var curveMode = c.curve.isNotEmpty;
  showToolSheet<void>(context, editor: ed, title: tr('ed.speed'), heightFactor: .5, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      return ListView(children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: SegmentedButton<bool>(
            segments: [
              ButtonSegment(value: false, label: Text(tr('ed.speedNormal'))),
              ButtonSegment(value: true, label: Text(tr('ed.speedCurve'))),
            ],
            selected: {curveMode},
            onSelectionChanged: (s) => setState(() {
              curveMode = s.first;
              ed.edit(() => c.curve = curveMode ? [for (var i = 0; i < 5; i++) SpeedPoint(i / 4, 1)] : []);
            }),
          ),
        ),
        const SizedBox(height: 12),
        if (!curveMode) ...[
          // Log-scale slider 0.2x .. 100x
          LabeledSlider(
            label: tr('ed.speed'),
            value: math.log(c.speed) / math.ln10,
            min: math.log(0.2) / math.ln10,
            max: 2,
            format: (v) => '${math.pow(10, v).toStringAsFixed(math.pow(10, v) < 10 ? 1 : 0)}x',
            onChanged: (v) => ed.live(() => c.speed = double.parse(math.pow(10, v).toStringAsFixed(2))),
            onEnd: ed.endEdit,
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(spacing: 8, children: [
              for (final s in [0.2, 0.5, 1.0, 2.0, 5.0, 10.0, 50.0, 100.0])
                ActionChip(label: Text('${s}x'), onPressed: () => ed.edit(() => c.speed = s)),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Text('${tr('duration')}: ${c.duration.toStringAsFixed(1)}s',
                style: const TextStyle(color: NurColors.textDim)),
          ),
        ] else ...[
          SizedBox(height: 150, child: _CurveEditor(editor: ed, clip: c)),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(spacing: 8, runSpacing: 6, children: [
              for (final e in _curvePresets.entries)
                ActionChip(
                  label: Text(e.key),
                  onPressed: () => ed.edit(() =>
                      c.curve = [for (var i = 0; i < e.value.length; i++) SpeedPoint(i / (e.value.length - 1), e.value[i])]),
                ),
            ]),
          ),
        ],
      ]);
    });
  });
}

class _CurveEditor extends StatelessWidget {
  const _CurveEditor({required this.editor, required this.clip});
  final EditorController editor;
  final MediaClip clip;

  // y in [0,1] ↔ speed in [0.1, 10] on a log scale.
  static double _toY(double s) => 1 - (math.log(s) / math.ln10 + 1) / 2;
  static double _toS(double y) => math.pow(10, (1 - y) * 2 - 1).toDouble();

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (ctx, cons) {
      final w = cons.maxWidth - 32, h = cons.maxHeight;
      return Stack(children: [
        Positioned(left: 16, top: 0, width: w, height: h, child: CustomPaint(painter: _CurvePainter(clip))),
        for (var i = 0; i < clip.curve.length; i++)
          Positioned(
            left: 16 + clip.curve[i].pos * w - 14,
            top: _toY(clip.curve[i].speed) * h - 14,
            child: GestureDetector(
              onPanUpdate: (d) => editor.live(() {
                final y = (_toY(clip.curve[i].speed) + d.delta.dy / h).clamp(0.0, 1.0);
                clip.curve[i].speed = double.parse(_toS(y).toStringAsFixed(2));
              }),
              onPanEnd: (_) => editor.endEdit(),
              child: Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle, border: Border.all(color: NurColors.pink, width: 3)),
              ),
            ),
          ),
      ]);
    });
  }
}

class _CurvePainter extends CustomPainter {
  _CurvePainter(this.c);
  final MediaClip c;
  @override
  void paint(Canvas canvas, Size size) {
    final grid = Paint()..color = NurColors.surface3;
    for (final s in [0.1, 1.0, 10.0]) {
      final y = _CurveEditor._toY(s) * size.height;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), grid);
      final tp = TextPainter(
          text: TextSpan(text: '${s}x', style: const TextStyle(fontSize: 9, color: NurColors.textDim)),
          textDirection: TextDirection.ltr)
        ..layout();
      tp.paint(canvas, Offset(2, y - 12));
    }
    final path = Path();
    for (var i = 0; i <= 60; i++) {
      final p = i / 60;
      final y = _CurveEditor._toY(c.speedAt(p).clamp(0.1, 10.0)) * size.height;
      i == 0 ? path.moveTo(p * size.width, y) : path.lineTo(p * size.width, y);
    }
    canvas.drawPath(path, Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..shader = NurColors.gradient.createShader(Offset.zero & size));
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}

// ------------------------------------------------------------------ Volume

void openVolume(BuildContext context, EditorController ed) {
  final c = ed.targetClip;
  final a = ed.selectedAudio;
  if (c == null && a == null) {
    showToolSheet<void>(context, editor: ed, title: tr('ed.volume'), heightFactor: .25, builder: (_) {
      return Column(children: [
        LabeledSlider(
          label: tr('ed.volume'),
          value: ed.project.mainVolume * 100,
          min: 0,
          max: 200,
          format: (v) => '${v.round()}%',
          onChanged: (v) => ed.live(() => ed.project.mainVolume = v / 100),
          onEnd: ed.endEdit,
        ),
      ]);
    });
    return;
  }
  showToolSheet<void>(context, editor: ed, title: tr('ed.volume'), heightFactor: .5, builder: (_) {
    return ListView(children: [
      LabeledSlider(
        label: tr('ed.volume'),
        value: (c?.volume ?? a!.volume) * 100,
        min: 0,
        max: 200,
        format: (v) => '${v.round()}%',
        onChanged: (v) => ed.live(() => c != null ? c.volume = v / 100 : a!.volume = v / 100),
        onEnd: ed.endEdit,
      ),
      if (a != null) ...[
        LabeledSlider(
          label: tr('ed.fadeIn'),
          value: a.fadeIn,
          min: 0,
          max: math.min(10, a.duration / 2),
          format: (v) => '${v.toStringAsFixed(1)}s',
          onChanged: (v) => ed.live(() => a.fadeIn = v),
          onEnd: ed.endEdit,
        ),
        LabeledSlider(
          label: tr('ed.fadeOut'),
          value: a.fadeOut,
          min: 0,
          max: math.min(10, a.duration / 2),
          format: (v) => '${v.toStringAsFixed(1)}s',
          onChanged: (v) => ed.live(() => a.fadeOut = v),
          onEnd: ed.endEdit,
        ),
      ],
      SwitchListTile(
        title: Text(tr('ed.voiceEnhance')),
        subtitle: const Text('Noise reduction · Clear voice', style: TextStyle(fontSize: 12, color: NurColors.textDim)),
        value: c?.voiceEnhance ?? a!.enhance,
        onChanged: (v) {
          ed.edit(() => c != null ? c.voiceEnhance = v : a!.enhance = v);
        },
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 6),
        child: Text(tr('ed.voiceChanger'), style: const TextStyle(color: NurColors.textDim)),
      ),
      TileStrip<VoiceEffect?>(
        items: [null, ...VoiceEffects.all],
        selected: (v) => v?.id == (c?.voiceEffect ?? a!.voiceEffect),
        label: (v) => v?.name ?? tr('none'),
        leading: (v) => Text(v?.icon ?? '🚫', style: const TextStyle(fontSize: 24)),
        onTap: (v) {
          ed.edit(() => c != null ? c.voiceEffect = v?.id : a!.voiceEffect = v?.id);
        },
      ),
    ]);
  });
}

// --------------------------------------------------------------- Animation

void openAnimation(BuildContext context, EditorController ed) {
  final c = ed.selectedClip;
  final o = ed.selectedOverlay;
  if (c == null && o == null) return toast(context, tr('selectClipFirst'));
  var tab = AnimType.inAnim;
  showToolSheet<void>(context, editor: ed, title: tr('ed.animation'), builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      AnimSpec? cur() => switch (tab) {
            AnimType.inAnim => c?.animIn ?? o?.animIn,
            AnimType.outAnim => c?.animOut ?? o?.animOut,
            AnimType.loop => o?.animLoop,
          };
      void set(AnimSpec? s) => ed.edit(() {
            switch (tab) {
              case AnimType.inAnim:
                c != null ? c.animIn = s : o!.animIn = s;
              case AnimType.outAnim:
                c != null ? c.animOut = s : o!.animOut = s;
              case AnimType.loop:
                o?.animLoop = s;
            }
          });
      return ListView(children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: SegmentedButton<AnimType>(
            segments: [
              ButtonSegment(value: AnimType.inAnim, label: Text(tr('ed.in'))),
              ButtonSegment(value: AnimType.outAnim, label: Text(tr('ed.out'))),
              if (o != null) ButtonSegment(value: AnimType.loop, label: Text(tr('ed.loop'))),
            ],
            selected: {tab},
            onSelectionChanged: (s) => setState(() => tab = s.first),
          ),
        ),
        const SizedBox(height: 12),
        TileStrip<AnimDef?>(
          items: [null, ...AnimationCatalog.ofType(tab)],
          selected: (a) => a?.id == cur()?.id,
          label: (a) => a?.name ?? tr('none'),
          leading: (a) => Text(a?.icon ?? '🚫', style: const TextStyle(fontSize: 22, color: NurColors.ink)),
          onTap: (a) {
            set(a == null ? null : AnimSpec(a.id, duration: tab == AnimType.loop ? 1.2 : 0.5));
          },
        ),
        if (cur() != null)
          LabeledSlider(
            label: tr('duration'),
            value: cur()!.duration,
            min: 0.1,
            max: tab == AnimType.loop ? 4 : 3,
            format: (v) => '${v.toStringAsFixed(1)}s',
            onChanged: (v) => ed.live(() => cur()!.duration = v),
            onEnd: ed.endEdit,
          ),
      ]);
    });
  });
}

// ----------------------------------------------------------------- Filters

void openFilters(BuildContext context, EditorController ed) {
  final c = ed.targetClip;
  if (c == null) return toast(context, tr('selectClipFirst'));
  var cat = FilterCatalog.categories.first;
  showToolSheet<void>(context, editor: ed, title: tr('ed.filters'), actions: [
    TextButton(
      onPressed: () => ed.edit(() {
        for (final x in ed.project.clips) {
          x
            ..filterId = c.filterId
            ..filterIntensity = c.filterIntensity;
        }
      }),
      child: const Text('Apply to all'),
    ),
  ], builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      final items = FilterCatalog.all.where((f) => f.category == cat).toList();
      return ListView(children: [
        CategoryChips(items: FilterCatalog.categories, selected: cat, onSelect: (v) => setState(() => cat = v)),
        const SizedBox(height: 8),
        _FilterStrip(
          clip: c,
          items: [null, ...items],
          onTap: (f) => ed.edit(() => c.filterId = f?.id),
        ),
        const SizedBox(height: 8),
        if (c.filterId != null)
          LabeledSlider(
            label: tr('intensity'),
            value: c.filterIntensity * 100,
            min: 0,
            max: 100,
            onChanged: (v) => ed.live(() => c.filterIntensity = v / 100),
            onEnd: ed.endEdit,
          ),
      ]);
    });
  });
}

// ------------------------------------------------------------------ Adjust

void openAdjust(BuildContext context, EditorController ed) {
  final c = ed.targetClip;
  if (c == null) return toast(context, tr('selectClipFirst'));
  showToolSheet<void>(context, editor: ed, title: tr('ed.adjust'), heightFactor: .5, actions: [
    TextButton(onPressed: () => ed.edit(() => c.adjust = ColorAdjust()), child: Text(tr('reset'))),
  ], builder: (_) {
    final a = c.adjust;
    Widget s(String label, double v, double min, void Function(double) set) => LabeledSlider(
          label: label,
          value: v,
          min: min,
          max: 100,
          onChanged: (x) => ed.live(() => set(x)),
          onEnd: ed.endEdit,
        );
    return ListView(children: [
      s('Brightness', a.brightness, -100, (v) => a.brightness = v),
      s('Contrast', a.contrast, -100, (v) => a.contrast = v),
      s('Saturation', a.saturation, -100, (v) => a.saturation = v),
      s('Warmth', a.warmth, -100, (v) => a.warmth = v),
      s('Sharpness', a.sharpness, 0, (v) => a.sharpness = v),
      s('Vignette', a.vignette, 0, (v) => a.vignette = v),
    ]);
  });
}

// --------------------------------------------------------------------- HSL

void openHsl(BuildContext context, EditorController ed) {
  final c = ed.targetClip;
  if (c == null) return toast(context, tr('selectClipFirst'));
  var ch = hslChannels.first;
  const colors = {
    'red': Colors.red,
    'yellow': Colors.yellow,
    'green': Colors.green,
    'cyan': Colors.cyan,
    'blue': Colors.blue,
    'magenta': Color(0xFFFF00FF),
  };
  showToolSheet<void>(context, editor: ed, title: 'HSL', heightFactor: .45, actions: [
    TextButton(onPressed: () => ed.edit(() => c.hsl.clear()), child: Text(tr('reset'))),
  ], builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      final v = c.hsl[ch] ?? HslValue();
      void upd(void Function(HslValue) f) => ed.live(() {
            c.hsl[ch] = v;
            f(v);
          });
      return ListView(children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
            for (final k in hslChannels)
              GestureDetector(
                onTap: () => setState(() => ch = k),
                child: Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: colors[k],
                    shape: BoxShape.circle,
                    border: Border.all(color: k == ch ? NurColors.ink : Colors.transparent, width: 3),
                  ),
                ),
              ),
          ]),
        ),
        const SizedBox(height: 8),
        LabeledSlider(label: 'Hue', value: v.hue, min: -60, max: 60, onChanged: (x) => upd((h) => h.hue = x), onEnd: ed.endEdit),
        LabeledSlider(label: 'Saturation', value: v.saturation, min: -100, max: 100, onChanged: (x) => upd((h) => h.saturation = x), onEnd: ed.endEdit),
        LabeledSlider(label: 'Lightness', value: v.lightness, min: -100, max: 100, onChanged: (x) => upd((h) => h.lightness = x), onEnd: ed.endEdit),
        const Padding(
          padding: EdgeInsets.all(16),
          child: Text('Per-color HSL is fully applied in the export; the preview shows an approximation.',
              style: TextStyle(fontSize: 11, color: NurColors.textDim)),
        ),
      ]);
    });
  });
}

// -------------------------------------------------------------------- Mask

void openMask(BuildContext context, EditorController ed) {
  final c = ed.targetClip;
  if (c == null) return toast(context, tr('selectClipFirst'));
  const icons = {
    MaskShape.linear: Icons.horizontal_rule,
    MaskShape.circle: Icons.circle_outlined,
    MaskShape.rectangle: Icons.crop_square,
    MaskShape.heart: Icons.favorite_border,
    MaskShape.star: Icons.star_border,
  };
  showToolSheet<void>(context, editor: ed, title: tr('ed.mask'), heightFactor: .55, builder: (_) {
    final m = c.mask;
    Widget s(String label, double v, double min, double max, void Function(double) set, {String Function(double)? f}) =>
        LabeledSlider(label: label, value: v, min: min, max: max, format: f, onChanged: (x) => ed.live(() => set(x)), onEnd: ed.endEdit);
    return ListView(children: [
      TileStrip<MaskShape?>(
        items: [null, ...MaskShape.values],
        selected: (s) => s == m?.shape,
        label: (s) => s?.name ?? tr('none'),
        leading: (s) => Icon(s == null ? Icons.block : icons[s], color: NurColors.ink),
        onTap: (s) => ed.edit(() => c.mask = s == null ? null : MaskData(shape: s, feather: m?.feather ?? .1)),
      ),
      if (m != null) ...[
        s('X', m.cx, 0, 1, (v) => m.cx = v, f: (v) => v.toStringAsFixed(2)),
        s('Y', m.cy, 0, 1, (v) => m.cy = v, f: (v) => v.toStringAsFixed(2)),
        s(tr('ed.size'), m.size, .05, 2, (v) => m.size = v, f: (v) => v.toStringAsFixed(2)),
        s(tr('ed.rotate'), m.rotation, -180, 180, (v) => m.rotation = v),
        s(tr('ed.feather'), m.feather * 100, 0, 100, (v) => m.feather = v / 100),
        SwitchListTile(title: Text(tr('ed.invert')), value: m.invert, onChanged: (v) => ed.edit(() => m.invert = v)),
      ],
    ]);
  });
}

// -------------------------------------------------------------- Chroma key

void openChroma(BuildContext context, EditorController ed) {
  final c = ed.selectedOverlay?.clip;
  if (c == null) {
    return toast(context, '${tr('ed.chroma')}: ${tr('ed.pip')}');
  }
  showToolSheet<void>(context, editor: ed, title: tr('ed.chroma'), heightFactor: .42, builder: (_) {
    final k = c.chroma;
    return ListView(children: [
      SwitchListTile(
        title: Text(tr('ed.chroma')),
        value: k != null,
        onChanged: (v) => ed.edit(() => c.chroma = v ? ChromaKey() : null),
      ),
      if (k != null) ...[
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 6),
          child: Text(tr('ed.pickColor'), style: const TextStyle(color: NurColors.textDim)),
        ),
        ColorRow(
          colors: const [0xFF00FF00, 0xFF00B140, 0xFF0047BB, 0xFF0000FF, 0xFFFFFFFF, 0xFF000000, 0xFFFF0000],
          selected: k.color,
          onPick: (v) => ed.edit(() => k.color = v),
        ),
        LabeledSlider(
          label: tr('ed.similarity'),
          value: k.similarity * 100,
          min: 1,
          max: 100,
          onChanged: (v) => ed.live(() => k.similarity = v / 100),
          onEnd: ed.endEdit,
        ),
        LabeledSlider(
          label: tr('ed.smoothness'),
          value: k.smoothness * 100,
          min: 0,
          max: 100,
          onChanged: (v) => ed.live(() => k.smoothness = v / 100),
          onEnd: ed.endEdit,
        ),
      ],
    ]);
  });
}

// -------------------------------------------------------------- Transition

void openTransition(BuildContext context, EditorController ed, int index) {
  if (index < 0 || index >= ed.project.clips.length - 1) return;
  final c = ed.project.clips[index];
  var cat = TransitionCatalog.byId(c.transition?.id)?.category ?? TransitionCatalog.categories.first;
  showToolSheet<void>(context, editor: ed, title: tr('ed.transition'), actions: [
    TextButton(
      onPressed: () => ed.edit(() {
        for (var i = 0; i < ed.project.clips.length - 1; i++) {
          ed.project.clips[i].transition =
              c.transition == null ? null : TransitionSpec(c.transition!.id, duration: c.transition!.duration);
        }
      }),
      child: const Text('Apply to all'),
    ),
  ], builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      final items = TransitionCatalog.all.where((t) => t.category == cat).toList();
      return ListView(children: [
        CategoryChips(items: TransitionCatalog.categories, selected: cat, onSelect: (v) => setState(() => cat = v)),
        const SizedBox(height: 8),
        TileStrip<TransitionDef?>(
          items: [null, ...items],
          selected: (t) => t?.id == c.transition?.id,
          label: (t) => t?.name ?? tr('none'),
          leading: (t) => Text(t?.icon ?? '🚫', style: const TextStyle(fontSize: 24, color: NurColors.ink)),
          onTap: (t) {
            ed.edit(() => c.transition = t == null ? null : TransitionSpec(t.id, duration: c.transition?.duration ?? .5));
          },
        ),
        if (c.transition != null)
          LabeledSlider(
            label: tr('duration'),
            value: c.transition!.duration,
            min: .1,
            max: 2,
            format: (v) => '${v.toStringAsFixed(1)}s',
            onChanged: (v) => ed.live(() => c.transition!.duration = v),
            onEnd: ed.endEdit,
          ),
      ]);
    });
  });
}

// -------------------------------------------------------------------- Crop

Future<void> openCrop(BuildContext context, EditorController ed) async {
  final c = ed.targetClip;
  if (c == null) return toast(context, tr('selectClipFirst'));
  String? frame = c.isImage ? c.path : null;
  if (frame == null) {
    final tmp = await getTemporaryDirectory();
    frame = await FfmpegService.instance.frameAt(c.path, c.trimStart + 0.1, '${tmp.path}/crop_${c.id}.jpg', w: 720);
  }
  if (frame == null || !context.mounted) return;
  final f = frame;
  var rect = c.crop == null ? const Rect.fromLTWH(0, 0, 1, 1) : Rect.fromLTWH(c.crop!.x, c.crop!.y, c.crop!.w, c.crop!.h);
  await showToolSheet<void>(context, editor: ed, title: tr('ed.crop'), heightFactor: .62, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      void ratio(double? r) {
        setState(() {
          if (r == null) {
            rect = const Rect.fromLTWH(0, 0, 1, 1);
          } else {
            final ar = r * c.height / c.width; // normalized w/h
            var w = 1.0, h = w / ar;
            if (h > 1) {
              h = 1;
              w = ar;
            }
            rect = Rect.fromLTWH((1 - w) / 2, (1 - h) / 2, w, h);
          }
        });
      }

      return Column(children: [
        Expanded(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Center(
              child: AspectRatio(
                aspectRatio: c.width / c.height,
                child: LayoutBuilder(builder: (_, cons) {
                  final W = cons.maxWidth, H = cons.maxHeight;
                  final r = Rect.fromLTWH(rect.left * W, rect.top * H, rect.width * W, rect.height * H);
                  return Stack(children: [
                    Positioned.fill(child: Image.file(File(f), fit: BoxFit.fill)),
                    Positioned.fill(child: CustomPaint(painter: _CropDim(r))),
                    Positioned.fromRect(
                      rect: r,
                      child: GestureDetector(
                        onPanUpdate: (d) => setState(() {
                          final nx = (rect.left + d.delta.dx / W).clamp(0.0, 1 - rect.width);
                          final ny = (rect.top + d.delta.dy / H).clamp(0.0, 1 - rect.height);
                          rect = Rect.fromLTWH(nx, ny, rect.width, rect.height);
                        }),
                        child: Container(decoration: BoxDecoration(border: Border.all(color: Colors.white, width: 2))),
                      ),
                    ),
                    Positioned(
                      left: r.right - 12,
                      top: r.bottom - 12,
                      child: GestureDetector(
                        onPanUpdate: (d) => setState(() {
                          final w = (rect.width + d.delta.dx / W).clamp(0.1, 1 - rect.left);
                          final h = (rect.height + d.delta.dy / H).clamp(0.1, 1 - rect.top);
                          rect = Rect.fromLTWH(rect.left, rect.top, w, h);
                        }),
                        child: Container(
                            width: 24, height: 24, decoration: const BoxDecoration(color: NurColors.pink, shape: BoxShape.circle)),
                      ),
                    ),
                  ]);
                }),
              ),
            ),
          ),
        ),
        Wrap(spacing: 8, children: [
          ActionChip(label: const Text('Free'), onPressed: () => ratio(null)),
          for (final r in CanvasRatio.values) ActionChip(label: Text(r.label), onPressed: () => ratio(r.value)),
        ]),
        Padding(
          padding: const EdgeInsets.all(12),
          child: GradientButton(
            label: tr('apply'),
            expand: true,
            onPressed: () {
              ed.edit(() => c.crop = rect.width > .99 && rect.height > .99
                  ? null
                  : NRect(rect.left, rect.top, rect.width, rect.height));
              Navigator.pop(ctx);
            },
          ),
        ),
      ]);
    });
  });
}

class _CropDim extends CustomPainter {
  _CropDim(this.r);
  final Rect r;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawPath(Path.combine(PathOperation.difference, Path()..addRect(Offset.zero & size), Path()..addRect(r)),
        Paint()..color = Colors.black54);
    final g = Paint()
      ..color = Colors.white38
      ..strokeWidth = 1;
    for (var i = 1; i < 3; i++) {
      canvas.drawLine(Offset(r.left + r.width * i / 3, r.top), Offset(r.left + r.width * i / 3, r.bottom), g);
      canvas.drawLine(Offset(r.left, r.top + r.height * i / 3), Offset(r.right, r.top + r.height * i / 3), g);
    }
  }

  @override
  bool shouldRepaint(_CropDim old) => old.r != r;
}

// ---------------------------------------------------------------- Effects

void openEffects(BuildContext context, EditorController ed) {
  var cat = EffectCatalog.categories.first;
  final sel = ed.selectedEffect;
  showToolSheet<void>(context, editor: ed, title: tr('ed.effects'), builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      final items = EffectCatalog.all.where((e) => e.category == cat).toList();
      final current = ed.selectedEffect ?? sel;
      return ListView(children: [
        CategoryChips(items: EffectCatalog.categories, selected: cat, onSelect: (v) => setState(() => cat = v)),
        const SizedBox(height: 8),
        TileStrip<EffectDef>(
          items: items,
          selected: (e) => e.id == current?.effectId,
          label: (e) => e.name,
          leading: (e) => Text(e.icon, style: const TextStyle(fontSize: 26)),
          onTap: (e) {
            ed.edit(() {
              if (current != null) {
                current.effectId = e.id;
              } else {
                final fx = EffectClip(
                  id: DateTime.now().microsecondsSinceEpoch.toString(),
                  effectId: e.id,
                  start: ed.time,
                  duration: math.max(1.0, math.min(3.0, ed.duration - ed.time)),
                );
                ed.project.effects.add(fx);
                ed.selection = Selection(SelKind.effect, fx.id);
              }
            });
          },
        ),
        if (current != null)
          LabeledSlider(
            label: tr('intensity'),
            value: current.intensity * 100,
            min: 0,
            max: 100,
            onChanged: (v) => ed.live(() => current.intensity = v / 100),
            onEnd: ed.endEdit,
          ),
      ]);
    });
  });
}


/// "Preset filters" row: a frame of the clip rendered through each filter.
class _FilterStrip extends StatelessWidget {
  const _FilterStrip({required this.clip, required this.items, required this.onTap});
  final MediaClip clip;
  final List<FilterDef?> items;
  final void Function(FilterDef?) onTap;

  @override
  Widget build(BuildContext context) {
    final frames = ThumbnailCache.instance.strip(clip.path, isImage: clip.isImage);
    final frame = frames.isEmpty ? null : frames[frames.length ~/ 2];
    return SizedBox(
      height: 148,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: items.length,
        separatorBuilder: (_, __) => const SizedBox(width: 10),
        itemBuilder: (_, i) {
          final f = items[i];
          final sel = f?.id == clip.filterId;
          final probe = MediaClip.fromJson(clip.toJson())
            ..filterId = f?.id
            ..filterIntensity = 1;
          Widget img = frame != null && File(frame).existsSync()
              ? Image.file(File(frame), fit: BoxFit.cover, cacheWidth: 200, gaplessPlayback: true)
              : ColoredBox(color: f?.swatch ?? NurColors.surface3);
          if (f != null) img = ColorFiltered(colorFilter: ColorFilter.matrix(Look.ofClip(probe).toMatrix()), child: img);
          return GestureDetector(
            onTap: () => onTap(f),
            child: SizedBox(
              width: 88,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                SizedBox(
                  width: 88,
                  height: 112,
                  child: Stack(fit: StackFit.expand, children: [
                    ClipRRect(borderRadius: BorderRadius.circular(18), child: img),
                    if (f == null)
                      const Center(child: Icon(Icons.block, color: Colors.white70, size: 26)),
                    Positioned(
                      left: 6,
                      right: 6,
                      bottom: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 6),
                        decoration: BoxDecoration(color: NurColors.ink.withValues(alpha: .85), borderRadius: BorderRadius.circular(20)),
                        child: Text(f?.name ?? tr('none'),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w700)),
                      ),
                    ),
                    if (sel)
                      Positioned(
                        top: 6,
                        right: 6,
                        child: Container(
                          padding: const EdgeInsets.all(2),
                          decoration: const BoxDecoration(color: NurColors.success, shape: BoxShape.circle),
                          child: const Icon(Icons.check, size: 14, color: Colors.white),
                        ),
                      ),
                    if (sel)
                      DecoratedBox(
                        decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(18), border: Border.all(color: NurColors.ink, width: 2.5)),
                      ),
                  ]),
                ),
                const SizedBox(height: 6),
                Padding(
                  padding: const EdgeInsets.only(left: 4),
                  child: Text(f?.category ?? 'Original',
                      maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, color: NurColors.textDim)),
                ),
              ]),
            ),
          );
        },
      ),
    );
  }
}
