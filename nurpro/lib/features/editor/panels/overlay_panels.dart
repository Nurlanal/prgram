// Panels for text, stickers, intro/outro, opacity/keyframes and paint.
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../../core/l10n/app_strings.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/catalogs/content_catalog.dart';
import '../../../data/models/project.dart';
import '../../../data/repositories/project_repository.dart';
import '../../../services/remote/remote_service.dart';
import '../editor_controller.dart';
import 'common.dart';

// -------------------------------------------------------------------- Text

Future<void> openTextEditor(BuildContext context, EditorController ed, {OverlayItem? existing}) async {
  final o = existing ?? ed.addText(TextPresets.styles.first.build(tr('ed.enterText')));
  final t = o.text!;
  final ctrl = TextEditingController(text: existing == null ? '' : t.text);
  var tab = 0;
  await showToolSheet<void>(context, editor: ed, title: tr('ed.text'), heightFactor: .55, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      Widget body;
      switch (tab) {
        case 0:
          body = GridView.count(
            crossAxisCount: 4,
            padding: const EdgeInsets.all(12),
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            children: [
              for (final p in TextPresets.styles)
                GestureDetector(
                  onTap: () {
                    if (!proGate(context, p.pro)) return;
                    ed.edit(() {
                      final keep = t.text;
                      final n = p.build(keep);
                      o.text = n..isCaption = t.isCaption;
                    });
                  },
                  child: Container(
                    decoration: BoxDecoration(color: NurColors.surface2, borderRadius: BorderRadius.circular(10)),
                    child: Stack(children: [
                      Center(child: _PresetPreview(p.build('Aa'))),
                      if (p.pro) const Positioned(top: 3, right: 3, child: ProBadge(small: true)),
                    ]),
                  ),
                ),
            ],
          );
        case 1:
          body = ListView(children: [
            for (final f in TextPresets.fonts)
              ListTile(
                dense: true,
                title: Text('${f.$2}  —  Nurpro Aa Əə Şş', style: TextStyle(fontFamily: f.$1, fontSize: 18)),
                trailing: o.text!.fontFamily == f.$1 ? const Icon(Icons.check, color: NurColors.pink) : null,
                onTap: () => ed.edit(() => o.text!.fontFamily = f.$1),
              ),
          ]);
        case 2:
          final x = o.text!;
          body = ListView(children: [
            _label(tr('ed.color')),
            ColorRow(selected: x.color, onPick: (v) => ed.edit(() => x.color = v | 0xFF000000)),
            _label(tr('ed.stroke')),
            ColorRow(selected: x.strokeColor, onPick: (v) => ed.edit(() => x.strokeColor = v | 0xFF000000)),
            LabeledSlider(
                label: tr('ed.stroke'), value: x.strokeWidth, min: 0, max: 16,
                onChanged: (v) => ed.live(() => x.strokeWidth = v), onEnd: ed.endEdit),
            _label(tr('ed.bg')),
            ColorRow(selected: x.bgColor, onPick: (v) => ed.edit(() => x.bgColor = v)),
            SwitchListTile(title: Text(tr('ed.shadow')), value: x.shadow, onChanged: (v) => ed.edit(() => x.shadow = v)),
            Row(children: [
              const SizedBox(width: 16),
              FilterChip(label: const Text('B'), selected: x.bold, onSelected: (v) => ed.edit(() => x.bold = v)),
              const SizedBox(width: 8),
              FilterChip(
                  label: const Text('I', style: TextStyle(fontStyle: FontStyle.italic)),
                  selected: x.italic,
                  onSelected: (v) => ed.edit(() => x.italic = v)),
            ]),
          ]);
        default:
          final x = o.text!;
          body = ListView(children: [
            _label(tr('ed.alignment')),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: SegmentedButton<TextAlignX>(
                segments: const [
                  ButtonSegment(value: TextAlignX.left, icon: Icon(Icons.format_align_left)),
                  ButtonSegment(value: TextAlignX.center, icon: Icon(Icons.format_align_center)),
                  ButtonSegment(value: TextAlignX.right, icon: Icon(Icons.format_align_right)),
                ],
                selected: {x.align},
                onSelectionChanged: (s) => ed.edit(() => x.align = s.first),
              ),
            ),
            LabeledSlider(
                label: tr('ed.spacing'), value: x.letterSpacing, min: -2, max: 20,
                onChanged: (v) => ed.live(() => x.letterSpacing = v), onEnd: ed.endEdit),
            LabeledSlider(
                label: 'Line', value: x.lineHeight, min: .8, max: 2.5, format: (v) => v.toStringAsFixed(1),
                onChanged: (v) => ed.live(() => x.lineHeight = v), onEnd: ed.endEdit),
          ]);
      }
      return Column(children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: TextField(
            controller: ctrl,
            autofocus: existing == null,
            minLines: 1,
            maxLines: 3,
            decoration: InputDecoration(
              hintText: tr('ed.enterText'),
              filled: true,
              fillColor: NurColors.surface2,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
            ),
            onChanged: (v) => ed.live(() => o.text!.text = v.isEmpty ? ' ' : v),
          ),
        ),
        // Size is always visible (not hidden in a tab behind the keyboard).
        LabeledSlider(
            label: tr('ed.size'), value: o.text!.fontSize.clamp(16, 200), min: 16, max: 200,
            format: (v) => v.round().toString(),
            onChanged: (v) => ed.live(() => o.text!.fontSize = v), onEnd: ed.endEdit),
        Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
          for (final (i, label) in [tr('ed.templates'), tr('ed.font'), tr('ed.style'), tr('ed.alignment')].indexed)
            TextButton(
              onPressed: () => setState(() => tab = i),
              child: Text(label, style: TextStyle(color: tab == i ? NurColors.pink : NurColors.textDim)),
            ),
        ]),
        Expanded(child: body),
      ]);
    });
  });
  if (o.text!.text.trim().isEmpty) {
    ed.edit(() => ed.project.overlays.remove(o));
  }
}

Widget _label(String s) => Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 6),
      child: Text(s, style: const TextStyle(color: NurColors.textDim, fontSize: 13)),
    );

class _PresetPreview extends StatelessWidget {
  const _PresetPreview(this.t);
  final TextData t;
  @override
  Widget build(BuildContext context) {
    final style = TextStyle(
      fontFamily: t.fontFamily,
      fontSize: 24,
      fontWeight: t.bold ? FontWeight.w800 : FontWeight.w400,
      fontStyle: t.italic ? FontStyle.italic : FontStyle.normal,
      color: Color(t.color),
      shadows: t.shadow ? [Shadow(color: Color(t.shadowColor), blurRadius: 8)] : null,
    );
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(color: Color(t.bgColor), borderRadius: BorderRadius.circular(6)),
      child: Stack(children: [
        if (t.strokeWidth > 0)
          Text('Aa',
              style: style.copyWith(
                  color: null,
                  shadows: null,
                  foreground: Paint()
                    ..style = PaintingStyle.stroke
                    ..strokeWidth = 3
                    ..color = Color(t.strokeColor))),
        Text('Aa', style: style),
      ]),
    );
  }
}

// ---------------------------------------------------------------- Stickers

void openStickers(BuildContext context, EditorController ed) {
  final groups = StickerCatalog.emojiGroups.keys.toList();
  var cat = groups.first;
  var tab = 0; // 0 emoji, 1 animated, 2 custom/gif
  showToolSheet<void>(context, editor: ed, title: tr('ed.stickers'), heightFactor: .5, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      Widget body;
      if (tab == 0) {
        body = Column(children: [
          CategoryChips(items: groups, selected: cat, onSelect: (v) => setState(() => cat = v)),
          Expanded(
            child: GridView.count(
              crossAxisCount: 6,
              padding: const EdgeInsets.all(12),
              children: [
                for (final e in StickerCatalog.emojiGroups[cat]!)
                  InkWell(
                    onTap: () {
                      ed.addEmoji(e);
                      Navigator.pop(ctx);
                    },
                    child: Center(child: Text(e, style: const TextStyle(fontSize: 32))),
                  ),
              ],
            ),
          ),
        ]);
      } else if (tab == 1) {
        body = GridView.count(
          crossAxisCount: 6,
          padding: const EdgeInsets.all(12),
          children: [
            for (final s in StickerCatalog.animated)
              InkWell(
                onTap: () {
                  ed.addEmoji(s.$1, loopAnim: s.$2);
                  Navigator.pop(ctx);
                },
                child: Center(child: _Bouncing(child: Text(s.$1, style: const TextStyle(fontSize: 32)))),
              ),
          ],
        );
      } else if (tab == 3) {
        // Stickers published from the admin panel.
        final remote = RemoteService.instance.stickers;
        body = GridView.count(
          crossAxisCount: 4,
          padding: const EdgeInsets.all(12),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          children: [
            for (final st in remote)
              InkWell(
                onTap: () async {
                  if (!proGate(context, st.pro)) return;
                  try {
                    final path = await RemoteService.instance.localFile(st.url);
                    await ed.addImageSticker(path);
                    if (ctx.mounted) Navigator.pop(ctx);
                  } catch (_) {
                    if (context.mounted) toast(context, tr('failed'));
                  }
                },
                child: Stack(children: [
                  Positioned.fill(child: Image.network(st.url, fit: BoxFit.contain,
                      errorBuilder: (_, __, ___) => const Icon(Icons.broken_image, color: NurColors.textDim))),
                  if (st.pro) const Positioned(top: 2, right: 2, child: ProBadge(small: true)),
                ]),
              ),
          ],
        );
      } else {
        body = ListView(padding: const EdgeInsets.all(16), children: [
          GradientButton(
            label: '${tr('ed.custom')} (PNG/JPG)',
            icon: Icons.image,
            expand: true,
            onPressed: () async {
              final x = await ImagePicker().pickImage(source: ImageSource.gallery);
              if (x == null) return;
              await ed.addImageSticker(x.path);
              if (ctx.mounted) Navigator.pop(ctx);
            },
          ),
          const SizedBox(height: 12),
          GradientButton(
            label: tr('ed.gif'),
            icon: Icons.gif_box,
            expand: true,
            onPressed: () async {
              final x = await ImagePicker().pickMedia();
              if (x == null) return;
              await ed.addImageSticker(x.path);
              if (ctx.mounted) Navigator.pop(ctx);
            },
          ),
          const SizedBox(height: 12),
          Text(tr('ed.cutout'), style: const TextStyle(color: NurColors.textDim, fontSize: 12)),
        ]);
      }
      return Column(children: [
        Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
          for (final (i, l) in [
            tr('ed.emoji'),
            'Animated',
            tr('ed.custom'),
            if (RemoteService.instance.stickers.isNotEmpty) 'Nurpro',
          ].indexed)
            TextButton(
                onPressed: () => setState(() => tab = i),
                child: Text(l, style: TextStyle(color: tab == i ? NurColors.pink : NurColors.textDim))),
        ]),
        Expanded(child: body),
      ]);
    });
  });
}

class _Bouncing extends StatefulWidget {
  const _Bouncing({required this.child});
  final Widget child;
  @override
  State<_Bouncing> createState() => _BouncingState();
}

class _BouncingState extends State<_Bouncing> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..repeat(reverse: true);
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      ScaleTransition(scale: Tween(begin: .85, end: 1.1).animate(_c), child: widget.child);
}

// ------------------------------------------------------------ Intro/outro

void openIntroOutro(BuildContext context, EditorController ed) {
  showToolSheet<void>(context, editor: ed, title: tr('ed.introOutro'), builder: (ctx) {
    return ListView(children: [
      for (final io in IntroOutro.all)
        ListTile(
          leading: CircleAvatar(
            backgroundColor: io.isIntro ? NurColors.purple : NurColors.pink,
            child: Icon(io.isIntro ? Icons.start : Icons.flag, color: Colors.white, size: 18),
          ),
          title: Text(io.name),
          subtitle: Text(io.lines.join(' · '), style: const TextStyle(color: NurColors.textDim)),
          onTap: () {
            ed.addIntroOutro(io);
            Navigator.pop(ctx);
          },
        ),
    ]);
  });
}

// ----------------------------------------------------- Opacity & keyframes

/// Size of the selected text/sticker/PIP (scales its transform, keyframe-aware).
void openOverlaySize(BuildContext context, EditorController ed) {
  final o = ed.selectedOverlay;
  if (o == null) return;
  showToolSheet<void>(context, editor: ed, title: tr('ed.size'), heightFactor: .25, builder: (_) {
    final k = ed.overlayTransformNow(o);
    return Column(children: [
      LabeledSlider(
        label: tr('ed.size'),
        value: (k.scale * 100).clamp(10, 800),
        min: 10,
        max: 800,
        format: (v) => '${v.round()}%',
        onChanged: (v) => ed.setOverlayTransform(o, k.copy()..scale = v / 100),
        onEnd: ed.endEdit,
      ),
    ]);
  });
}

void openOpacity(BuildContext context, EditorController ed) {
  final o = ed.selectedOverlay;
  if (o == null) return;
  showToolSheet<void>(context, editor: ed, title: tr('ed.opacity'), heightFactor: .25, builder: (_) {
    final k = ed.overlayTransformNow(o);
    return Column(children: [
      LabeledSlider(
        label: tr('ed.opacity'),
        value: k.opacity * 100,
        min: 0,
        max: 100,
        onChanged: (v) => ed.setOverlayTransform(o, k.copy()..opacity = v / 100),
        onEnd: ed.endEdit,
      ),
    ]);
  });
}

// -------------------------------------------------------------------- Paint

class _Stroke {
  _Stroke(this.color, this.width, this.erase);
  final Color color;
  final double width;
  final bool erase;
  final points = <Offset>[];
}

Future<void> openPaint(BuildContext context, EditorController ed) async {
  final strokes = <_Stroke>[];
  var color = Colors.white;
  var width = 8.0;
  var erase = false;
  final ratio = ed.project.ratio.value;
  final saved = await Navigator.of(context).push<bool>(MaterialPageRoute(
    fullscreenDialog: true,
    builder: (ctx) => StatefulBuilder(builder: (ctx, setState) {
      return Scaffold(
        backgroundColor: Colors.black,
        appBar: AppBar(
          title: Text(tr('ed.paint')),
          actions: [
            IconButton(
                icon: const Icon(Icons.undo),
                onPressed: () => setState(() {
                      if (strokes.isNotEmpty) strokes.removeLast();
                    })),
            IconButton(icon: const Icon(Icons.delete_outline), onPressed: () => setState(strokes.clear)),
            IconButton(icon: const Icon(Icons.check), onPressed: () => Navigator.pop(ctx, true)),
          ],
        ),
        body: Column(children: [
          Expanded(
            child: Center(
              child: AspectRatio(
                aspectRatio: ratio,
                child: LayoutBuilder(builder: (_, cons) {
                  return GestureDetector(
                    onPanStart: (d) => setState(() => strokes.add(_Stroke(color, width, erase)..points.add(d.localPosition / cons.maxWidth))),
                    onPanUpdate: (d) => setState(() => strokes.last.points.add(d.localPosition / cons.maxWidth)),
                    child: Container(
                      decoration: BoxDecoration(border: Border.all(color: Colors.white24)),
                      child: CustomPaint(painter: _StrokePainter(strokes, cons.maxWidth), size: Size.infinite),
                    ),
                  );
                }),
              ),
            ),
          ),
          Container(
            color: NurColors.surface,
            padding: const EdgeInsets.only(bottom: 16, top: 8),
            child: Column(children: [
              Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                ChoiceChip(label: Text(tr('ed.brush')), selected: !erase, onSelected: (_) => setState(() => erase = false)),
                const SizedBox(width: 8),
                ChoiceChip(label: Text(tr('ed.eraser')), selected: erase, onSelected: (_) => setState(() => erase = true)),
              ]),
              LabeledSlider(label: tr('ed.size'), value: width, min: 2, max: 40, onChanged: (v) => setState(() => width = v)),
              ColorRow(selected: color.toARGB32(), onPick: (v) => setState(() => color = Color(v | 0xFF000000))),
            ]),
          ),
        ]),
      );
    }),
  ));
  if (saved != true || strokes.isEmpty) return;
  // Render strokes to a transparent PNG at 1080 px width.
  const w = 1080.0;
  final h = w / ratio;
  final rec = ui.PictureRecorder();
  final canvas = Canvas(rec);
  _StrokePainter(strokes, w).paint(canvas, Size(w, h));
  final img = await rec.endRecording().toImage(w.toInt(), h.toInt());
  final bytes = await img.toByteData(format: ui.ImageByteFormat.png);
  final out = ProjectRepository.newFile(ed.project.id, 'png');
  await File(out).writeAsBytes(bytes!.buffer.asUint8List());
  ed.addDoodle(out);
}

class _StrokePainter extends CustomPainter {
  _StrokePainter(this.strokes, this.scale);
  final List<_Stroke> strokes;
  final double scale;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.saveLayer(Offset.zero & size, Paint());
    for (final s in strokes) {
      final p = Paint()
        ..color = s.color
        ..strokeWidth = s.width * scale / 360
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..style = PaintingStyle.stroke
        ..blendMode = s.erase ? BlendMode.clear : BlendMode.srcOver;
      final path = Path();
      for (var i = 0; i < s.points.length; i++) {
        final o = s.points[i] * scale;
        i == 0 ? path.moveTo(o.dx, o.dy) : path.lineTo(o.dx, o.dy);
      }
      if (s.points.length == 1) path.lineTo(s.points[0].dx * scale + .1, s.points[0].dy * scale);
      canvas.drawPath(path, p);
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}
