// In / out / loop animations for clips, text and stickers.
// The same definition drives the Flutter preview (evaluate) and the FFmpeg
// export (expressions), so both stay in sync.
import 'dart:math' as math;

import '../models/project.dart';

enum AnimType { inAnim, outAnim, loop }

class AnimDef {
  const AnimDef(this.id, this.name, this.type, this.icon,
      {this.dx = 0, this.dy = 0, this.scale = 1, this.rot = 0, this.alpha = 1, this.pro = false});
  final String id, name, icon;
  final AnimType type;
  // For in/out: the "far" state (start of in-anim / end of out-anim).
  final double dx, dy; // canvas fractions
  final double scale, rot, alpha;
  final bool pro;
}

/// Additive/multiplicative motion delta produced by animations.
class Motion {
  Motion({this.dx = 0, this.dy = 0, this.scale = 1, this.rot = 0, this.alpha = 1});
  double dx, dy, scale, rot, alpha;
}

/// Same as Motion but as FFmpeg expression strings in variable `t` (timeline time).
class MotionExpr {
  final dx = <String>[];
  final dy = <String>[];
  final scale = <String>[];
  final rot = <String>[];

  /// fade filters (alpha) to append: (type 'in'|'out', start, duration).
  final fades = <(String, double, double)>[];

  String sum(List<String> parts) => parts.isEmpty ? '0' : parts.map((e) => '($e)').join('+');
  String prod(List<String> parts) => parts.isEmpty ? '1' : parts.map((e) => '($e)').join('*');
}

class AnimationCatalog {
  AnimationCatalog._();

  static const all = <AnimDef>[
    // In
    AnimDef('fade_in', 'Fade', AnimType.inAnim, '◐', alpha: 0),
    AnimDef('slide_l_in', 'Slide →', AnimType.inAnim, '⇢', dx: -0.6, alpha: 0),
    AnimDef('slide_r_in', 'Slide ←', AnimType.inAnim, '⇠', dx: 0.6, alpha: 0),
    AnimDef('slide_up_in', 'Rise', AnimType.inAnim, '⇡', dy: 0.4, alpha: 0),
    AnimDef('drop_in', 'Drop', AnimType.inAnim, '⇣', dy: -0.4, alpha: 0),
    AnimDef('zoom_in', 'Zoom In', AnimType.inAnim, '⊕', scale: 0.2, alpha: 0),
    AnimDef('zoom_out_in', 'Zoom Out', AnimType.inAnim, '⊖', scale: 2.2, alpha: 0),
    AnimDef('spin_in', 'Spin', AnimType.inAnim, '↻', rot: -360, scale: 0.3, alpha: 0, pro: true),
    // Out
    AnimDef('fade_out', 'Fade', AnimType.outAnim, '◑', alpha: 0),
    AnimDef('slide_l_out', 'Slide ←', AnimType.outAnim, '⇠', dx: -0.6, alpha: 0),
    AnimDef('slide_r_out', 'Slide →', AnimType.outAnim, '⇢', dx: 0.6, alpha: 0),
    AnimDef('sink_out', 'Sink', AnimType.outAnim, '⇣', dy: 0.4, alpha: 0),
    AnimDef('zoom_out', 'Shrink', AnimType.outAnim, '⊖', scale: 0.2, alpha: 0),
    AnimDef('blowup_out', 'Blow Up', AnimType.outAnim, '⊕', scale: 2.5, alpha: 0),
    AnimDef('spin_out', 'Spin', AnimType.outAnim, '↺', rot: 360, scale: 0.3, alpha: 0, pro: true),
    // Loop
    AnimDef('pulse', 'Pulse', AnimType.loop, '💓'),
    AnimDef('wobble', 'Wobble', AnimType.loop, '〰'),
    AnimDef('float', 'Float', AnimType.loop, '🎈'),
    AnimDef('spin', 'Spin', AnimType.loop, '🌀'),
    AnimDef('swing', 'Swing', AnimType.loop, '🎐', pro: true),
  ];

  static List<AnimDef> ofType(AnimType t) => all.where((a) => a.type == t).toList();

  static AnimDef? byId(String? id) {
    for (final a in all) {
      if (a.id == id) return a;
    }
    return null;
  }

  static double _easeOut(double p) => 1 - (1 - p) * (1 - p);
  static double _easeIn(double p) => p * p;

  /// Preview evaluation at local time [lt] inside an item of length [dur].
  static Motion evaluate({AnimSpec? inA, AnimSpec? outA, AnimSpec? loopA, required double lt, required double dur}) {
    final m = Motion();
    final i = byId(inA?.id);
    if (i != null && inA != null) {
      final d = inA.duration.clamp(0.05, dur);
      final e = _easeOut((lt / d).clamp(0.0, 1.0));
      _apply(m, i, 1 - e);
    }
    final o = byId(outA?.id);
    if (o != null && outA != null) {
      final d = outA.duration.clamp(0.05, dur);
      final q = _easeIn(((lt - (dur - d)) / d).clamp(0.0, 1.0));
      _apply(m, o, q);
    }
    final l = byId(loopA?.id);
    if (l != null && loopA != null) {
      final period = loopA.duration.clamp(0.2, 10.0);
      final w = 2 * math.pi * lt / period;
      switch (l.id) {
        case 'pulse':
          m.scale *= 1 + 0.08 * math.sin(w);
        case 'wobble':
          m.rot += 8 * math.sin(w);
        case 'float':
          m.dy += 0.02 * math.sin(w);
        case 'spin':
          m.rot += 360 * lt / period;
        case 'swing':
          m.rot += 15 * math.sin(w);
          m.dx += 0.02 * math.sin(w);
      }
    }
    return m;
  }

  /// Blend motion toward [a]'s far state by factor [f] (0 = neutral, 1 = far).
  static void _apply(Motion m, AnimDef a, double f) {
    m.dx += a.dx * f;
    m.dy += a.dy * f;
    m.scale *= 1 + (a.scale - 1) * f;
    m.rot += a.rot * f;
    m.alpha *= 1 + (a.alpha - 1) * f;
  }

  /// FFmpeg expressions for an item placed at timeline [start] with length [dur].
  static MotionExpr expressions({AnimSpec? inA, AnimSpec? outA, AnimSpec? loopA, required double start, required double dur}) {
    final x = MotionExpr();
    String n(double v) => v.toStringAsFixed(4);
    final lt = '(t-${n(start)})';
    final i = byId(inA?.id);
    if (i != null && inA != null) {
      final d = inA.duration.clamp(0.05, dur);
      final f = '(pow(1-clip($lt/${n(d)},0,1),2))'; // 1 - easeOut
      _exprApply(x, i, f, n);
      if (i.alpha < 1) x.fades.add(('in', start, d));
    }
    final o = byId(outA?.id);
    if (o != null && outA != null) {
      final d = outA.duration.clamp(0.05, dur);
      final f = '(pow(clip(($lt-${n(dur - d)})/${n(d)},0,1),2))';
      _exprApply(x, o, f, n);
      if (o.alpha < 1) x.fades.add(('out', start + dur - d, d));
    }
    final l = byId(loopA?.id);
    if (l != null && loopA != null) {
      final p = n(loopA.duration.clamp(0.2, 10.0));
      final w = '(2*PI*$lt/$p)';
      switch (l.id) {
        case 'pulse':
          x.scale.add('1+0.08*sin($w)');
        case 'wobble':
          x.rot.add('8*sin($w)');
        case 'float':
          x.dy.add('0.02*sin($w)');
        case 'spin':
          x.rot.add('360*$lt/$p');
        case 'swing':
          x.rot.add('15*sin($w)');
          x.dx.add('0.02*sin($w)');
      }
    }
    return x;
  }

  static void _exprApply(MotionExpr x, AnimDef a, String f, String Function(double) n) {
    if (a.dx != 0) x.dx.add('${n(a.dx)}*$f');
    if (a.dy != 0) x.dy.add('${n(a.dy)}*$f');
    if (a.scale != 1) x.scale.add('1+${n(a.scale - 1)}*$f');
    if (a.rot != 0) x.rot.add('${n(a.rot)}*$f');
  }
}
