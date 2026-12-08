// Multi-layer timeline with a fixed centre playhead.
//  • one finger drag  → scrub
//  • two-finger pinch → zoom (pixels per second)
//  • tap item → select; drag handles → trim; drag selected item → move
//  • long-press a main clip → reorder sheet
//  • square between clips → transition
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../../../data/models/project.dart';
import '../../../services/media/thumbnail_cache.dart';
import '../editor_controller.dart';
import '../playback.dart';

class TimelineView extends StatefulWidget {
  const TimelineView({
    super.key,
    required this.editor,
    required this.engine,
    required this.onAddClip,
    required this.onTransition,
    required this.onReorder,
  });
  final EditorController editor;
  final PlaybackEngine engine;
  final VoidCallback onAddClip;
  final void Function(int index) onTransition;
  final VoidCallback onReorder;

  @override
  State<TimelineView> createState() => _TimelineViewState();
}

class _Lane {
  _Lane(this.kind, this.color);
  final String kind;
  final Color color;
  final items = <_Item>[];
}

class _Item {
  _Item(this.sel, this.start, this.duration, this.label, this.color, {this.icon});
  final Selection sel;
  final double start, duration;
  final String label;
  final Color color;
  final IconData? icon;
}

class _TimelineViewState extends State<TimelineView> {
  double _zoomStart = 60;
  static const _mainH = 56.0, _laneH = 30.0, _rulerH = 22.0;

  EditorController get ed => widget.editor;
  Project get p => ed.project;

  @override
  void initState() {
    super.initState();
    ThumbnailCache.instance.addListener(_refresh);
  }

  @override
  void dispose() {
    ThumbnailCache.instance.removeListener(_refresh);
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  List<_Lane> _lanes() {
    final groups = <String, List<_Item>>{
      'pip': [],
      'text': [],
      'sticker': [],
      'effect': [],
      'audio': [],
      'voice': [],
    };
    for (final o in p.overlays) {
      final sel = Selection(SelKind.overlay, o.id);
      switch (o.kind) {
        case OverlayKind.pip:
          groups['pip']!.add(_Item(sel, o.start, o.duration, 'PIP', NurColors.trackPip, icon: Icons.picture_in_picture));
        case OverlayKind.text:
          final t = o.text!.text.replaceAll('\n', ' ');
          groups['text']!.add(_Item(sel, o.start, o.duration, t, NurColors.trackText,
              icon: o.text!.isCaption ? Icons.closed_caption : Icons.title));
        case OverlayKind.sticker:
          groups['sticker']!.add(_Item(sel, o.start, o.duration, o.emoji ?? 'Sticker', NurColors.trackSticker));
        case OverlayKind.doodle:
          groups['sticker']!.add(_Item(sel, o.start, o.duration, 'Paint', NurColors.trackDoodle, icon: Icons.brush));
      }
    }
    for (final e in p.effects) {
      groups['effect']!.add(_Item(Selection(SelKind.effect, e.id), e.start, e.duration, e.effectId, NurColors.trackEffect,
          icon: Icons.auto_awesome));
    }
    for (final a in p.audio) {
      final voice = a.kind == AudioKind.voiceover || a.kind == AudioKind.tts || a.kind == AudioKind.extracted;
      groups[voice ? 'voice' : 'audio']!.add(_Item(Selection(SelKind.audio, a.id), a.start, a.duration, a.title,
          voice ? NurColors.trackVoice : NurColors.trackAudio,
          icon: voice ? Icons.mic : Icons.music_note));
    }
    final lanes = <_Lane>[];
    for (final g in groups.entries) {
      final items = [...g.value]..sort((a, b) => a.start.compareTo(b.start));
      final mine = <_Lane>[];
      for (final it in items) {
        _Lane? lane;
        for (final l in mine) {
          final last = l.items.last;
          if (last.start + last.duration <= it.start + 1e-3) {
            lane = l;
            break;
          }
        }
        lane ??= (_Lane(g.key, it.color)..items.clear());
        if (!mine.contains(lane)) mine.add(lane);
        lane.items.add(it);
      }
      lanes.addAll(mine);
    }
    return lanes;
  }

  @override
  Widget build(BuildContext context) {
    final lanes = _lanes();
    return LayoutBuilder(builder: (context, cons) {
      final w = cons.maxWidth;
      final cx = w / 2;
      double x(double t) => cx + (t - ed.time) * ed.pps;
      final contentH = _rulerH + _mainH + 10 + lanes.length * (_laneH + 4) + 10;

      return GestureDetector(
        behavior: HitTestBehavior.opaque,
        onScaleStart: (d) {
          _zoomStart = ed.pps;
          if (ed.playing) widget.engine.pause();
        },
        onScaleUpdate: (d) {
          if (d.pointerCount >= 2) {
            ed.setZoom(_zoomStart * d.horizontalScale);
          } else {
            ed.seek(ed.time - d.focalPointDelta.dx / ed.pps);
            widget.engine.sync();
          }
        },
        child: ClipRect(
          child: SingleChildScrollView(
            physics: const ClampingScrollPhysics(),
            child: SizedBox(
              height: math.max(contentH, cons.maxHeight),
              child: Stack(clipBehavior: Clip.none, children: [
                // Ruler
                Positioned(left: 0, right: 0, top: 0, height: _rulerH, child: CustomPaint(painter: _RulerPainter(ed, x))),
                // Main track
                ..._mainTrack(x),
                // Add clip button
                Positioned(
                  left: x(p.mainDuration) + 8,
                  top: _rulerH + 10,
                  child: _AddButton(onTap: widget.onAddClip),
                ),
                // Lanes
                for (var li = 0; li < lanes.length; li++)
                  for (final it in lanes[li].items)
                    _itemWidget(it, x, _rulerH + _mainH + 14 + li * (_laneH + 4)),
                // Playhead
                Positioned(
                  left: cx - 1,
                  top: 0,
                  bottom: 0,
                  child: IgnorePointer(
                    child: Container(
                      width: 2,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .6), blurRadius: 4)],
                      ),
                    ),
                  ),
                ),
              ]),
            ),
          ),
        ),
      );
    });
  }

  List<Widget> _mainTrack(double Function(double) x) {
    final out = <Widget>[];
    final starts = p.clipStarts();
    const top = _rulerH + 6;
    if (p.clips.isEmpty) {
      out.add(Positioned(
        left: x(0),
        top: top,
        height: _mainH,
        child: Center(child: Text('  ${'+'}', style: const TextStyle(color: NurColors.textDim))),
      ));
    }
    for (var i = 0; i < p.clips.length; i++) {
      final c = p.clips[i];
      final left = x(starts[i]);
      final width = math.max(4.0, c.duration * ed.pps - 2);
      final selected = ed.selection.kind == SelKind.clip && ed.selection.id == c.id;
      out.add(Positioned(
        left: left,
        top: top,
        width: width,
        height: _mainH,
        child: GestureDetector(
          onTap: () => ed.select(selected ? Selection.none : Selection(SelKind.clip, c.id)),
          onLongPress: widget.onReorder,
          child: _ClipTile(clip: c, width: width, pps: ed.pps, selected: selected),
        ),
      ));
      if (selected) {
        out.add(_handle(left - 14, top, _mainH, (dx) => ed.trimClip(c, left: true, deltaTimeline: dx / ed.pps)));
        out.add(_handle(left + width, top, _mainH, (dx) => ed.trimClip(c, left: false, deltaTimeline: dx / ed.pps)));
      }
      if (i < p.clips.length - 1) {
        final bx = x(starts[i + 1]) - 11;
        final has = c.transition != null;
        out.add(Positioned(
          left: bx,
          top: top + _mainH / 2 - 11,
          child: GestureDetector(
            onTap: () => widget.onTransition(i),
            child: Container(
              width: 22,
              height: 22,
              decoration: BoxDecoration(
                color: has ? NurColors.pink : Colors.white,
                borderRadius: BorderRadius.circular(5),
                boxShadow: const [BoxShadow(color: Colors.black54, blurRadius: 3)],
              ),
              child: Icon(has ? Icons.swap_horiz : Icons.add, size: 15, color: has ? Colors.white : Colors.black),
            ),
          ),
        ));
      }
    }
    return out;
  }

  Widget _handle(double left, double top, double h, void Function(double dx) onDrag) {
    return Positioned(
      left: left,
      top: top,
      width: 14,
      height: h,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onHorizontalDragUpdate: (d) => onDrag(d.delta.dx),
        onHorizontalDragEnd: (_) => ed.endEdit(),
        child: Container(
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(4)),
          child: const Center(child: Icon(Icons.drag_indicator, size: 12, color: Colors.black)),
        ),
      ),
    );
  }

  Widget _itemWidget(_Item it, double Function(double) x, double top) {
    final left = x(it.start);
    final width = math.max(6.0, it.duration * ed.pps);
    final selected = ed.selection.kind == it.sel.kind && ed.selection.id == it.sel.id;
    final children = <Widget>[
      Positioned(
        left: left,
        top: top,
        width: width,
        height: _laneH,
        child: GestureDetector(
          onTap: () => ed.select(selected ? Selection.none : it.sel),
          onHorizontalDragUpdate: selected ? (d) => ed.moveItem(deltaStart: d.delta.dx / ed.pps) : null,
          onHorizontalDragEnd: selected ? (_) => ed.endEdit() : null,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            decoration: BoxDecoration(
              color: it.color.withValues(alpha: selected ? 1 : .8),
              borderRadius: BorderRadius.circular(6),
              border: selected ? Border.all(color: Colors.white, width: 2) : null,
            ),
            child: Row(children: [
              if (it.icon != null) ...[Icon(it.icon, size: 13, color: Colors.white), const SizedBox(width: 4)],
              Expanded(
                child: Text(it.label,
                    maxLines: 1,
                    overflow: TextOverflow.clip,
                    style: const TextStyle(fontSize: 11, color: Colors.white, fontWeight: FontWeight.w600)),
              ),
            ]),
          ),
        ),
      ),
    ];
    if (selected) {
      children.add(_handle(left - 14, top, _laneH, (dx) {
        final d = dx / ed.pps;
        if (d != 0) ed.moveItem(deltaStart: d, deltaDuration: -d);
      }));
      children.add(_handle(left + width, top, _laneH, (dx) => ed.moveItem(deltaStart: 0, deltaDuration: dx / ed.pps)));
    }
    return Stack(clipBehavior: Clip.none, children: children);
  }
}

class _ClipTile extends StatelessWidget {
  const _ClipTile({required this.clip, required this.width, required this.pps, required this.selected});
  final MediaClip clip;
  final double width, pps;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    final frames = ThumbnailCache.instance.strip(clip.path, isImage: clip.isImage);
    const fw = 44.0;
    final n = math.max(1, (width / fw).ceil());
    return Container(
      decoration: BoxDecoration(
        color: NurColors.trackVideo,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: selected ? Colors.white : Colors.transparent, width: 2),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(fit: StackFit.expand, children: [
        if (frames.isNotEmpty)
          Row(
            children: List.generate(n, (j) {
              final local = j * fw / pps;
              final src = clip.isImage ? 0.0 : clip.trimStart + clip.sourceOffsetAt(local);
              final idx = clip.isImage ? 0 : src.floor().clamp(0, frames.length - 1);
              return SizedBox(
                width: fw,
                child: Image.file(File(frames[idx]), fit: BoxFit.cover, gaplessPlayback: true, cacheWidth: 96),
              );
            }),
          ),
        Positioned(
          left: 4,
          bottom: 2,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
            decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(4)),
            child: Text(
              '${clip.duration.toStringAsFixed(1)}s${clip.speed != 1 || clip.curve.isNotEmpty ? ' · ${clip.effectiveSpeed.toStringAsFixed(1)}x' : ''}',
              style: const TextStyle(fontSize: 9, color: Colors.white),
            ),
          ),
        ),
        if (clip.volume == 0 && clip.hasAudio)
          const Positioned(right: 4, top: 2, child: Icon(Icons.volume_off, size: 12, color: Colors.white)),
      ]),
    );
  }
}

class _AddButton extends StatelessWidget {
  const _AddButton({required this.onTap});
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => GestureDetector(
        onTap: onTap,
        child: Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(gradient: NurColors.gradient, borderRadius: BorderRadius.circular(10)),
          child: const Icon(Icons.add, color: Colors.white),
        ),
      );
}

class _RulerPainter extends CustomPainter {
  _RulerPainter(this.ed, this.x);
  final EditorController ed;
  final double Function(double) x;

  @override
  void paint(Canvas canvas, Size size) {
    final pps = ed.pps;
    // Choose a tick step that keeps labels ~80px apart.
    const steps = [0.25, 0.5, 1.0, 2.0, 5.0, 10.0, 30.0, 60.0];
    final step = steps.firstWhere((s) => s * pps >= 70, orElse: () => 60);
    final tickPaint = Paint()..color = NurColors.textDim;
    final t0 = ((ed.time - size.width / 2 / pps) / step).floor() * step;
    for (var t = math.max(0.0, t0); t <= ed.duration + step; t += step) {
      final px = x(t);
      if (px < -50 || px > size.width + 50) continue;
      canvas.drawLine(Offset(px, size.height - 6), Offset(px, size.height), tickPaint);
      final mm = (t ~/ 60).toString().padLeft(2, '0');
      final ss = (t % 60).floor().toString().padLeft(2, '0');
      final tp = TextPainter(
        text: TextSpan(text: step < 1 ? '${t.toStringAsFixed(2)}s' : '$mm:$ss', style: const TextStyle(fontSize: 9, color: NurColors.textDim)),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(px - tp.width / 2, 0));
      // minor ticks
      for (var k = 1; k < 4; k++) {
        final mx = x(t + step * k / 4);
        canvas.drawLine(Offset(mx, size.height - 3), Offset(mx, size.height), tickPaint);
      }
    }
    // Beats (yellow) and highlight markers (pink).
    final beat = Paint()..color = NurColors.gold;
    for (final b in ed.project.beats) {
      canvas.drawCircle(Offset(x(b), size.height - 2), 3, beat);
    }
    final mark = Paint()..color = NurColors.pink;
    for (final m in ed.project.markers) {
      final px = x(m);
      canvas.drawPath(
          Path()
            ..moveTo(px - 4, size.height - 10)
            ..lineTo(px + 4, size.height - 10)
            ..lineTo(px, size.height - 4)
            ..close(),
          mark);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}
