// Project data model. Everything is plain mutable objects with JSON
// (de)serialization so that:
//  * projects are stored as JSON strings in Hive (no code generation needed),
//  * undo/redo can snapshot the whole project cheaply,
//  * the FFmpeg command builder can be unit-tested with plain objects.
import 'dart:ui' show Rect;

double _d(Object? v, [double def = 0]) => v == null ? def : (v as num).toDouble();
int _i(Object? v, [int def = 0]) => v == null ? def : (v as num).toInt();
bool _b(Object? v, [bool def = false]) => v == null ? def : v as bool;

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------

enum CanvasRatio {
  r9x16(9, 16, '9:16'),
  r1x1(1, 1, '1:1'),
  r4x5(4, 5, '4:5'),
  r16x9(16, 9, '16:9'),
  r4x3(4, 3, '4:3');

  const CanvasRatio(this.w, this.h, this.label);
  final int w;
  final int h;
  final String label;
  double get value => w / h;

  /// Output size for a given "p" quality (short side), rounded to even numbers.
  (int, int) sizeFor(int shortSide) {
    int even(double v) => (v / 2).round() * 2;
    if (w <= h) return (shortSide, even(shortSide * h / w));
    return (even(shortSide * w / h), shortSide);
  }
}

enum BackgroundType { color, blur, image }

class CanvasBackground {
  CanvasBackground({this.type = BackgroundType.color, this.color = 0xFF000000, this.blur = 20, this.imagePath});
  BackgroundType type;
  int color;
  double blur;
  String? imagePath;

  Map<String, dynamic> toJson() => {'type': type.name, 'color': color, 'blur': blur, 'imagePath': imagePath};
  factory CanvasBackground.fromJson(Map<String, dynamic> j) => CanvasBackground(
        type: BackgroundType.values.byName(j['type'] as String? ?? 'color'),
        color: _i(j['color'], 0xFF000000),
        blur: _d(j['blur'], 20),
        imagePath: j['imagePath'] as String?,
      );
}

// ---------------------------------------------------------------------------
// Color / look
// ---------------------------------------------------------------------------

/// Basic adjustments. All values are 0 = neutral, range -100..100
/// (sharpness and vignette are 0..100).
class ColorAdjust {
  ColorAdjust({
    this.brightness = 0,
    this.contrast = 0,
    this.saturation = 0,
    this.warmth = 0,
    this.sharpness = 0,
    this.vignette = 0,
  });
  double brightness, contrast, saturation, warmth, sharpness, vignette;

  bool get isNeutral =>
      brightness == 0 && contrast == 0 && saturation == 0 && warmth == 0 && sharpness == 0 && vignette == 0;

  Map<String, dynamic> toJson() => {
        'brightness': brightness,
        'contrast': contrast,
        'saturation': saturation,
        'warmth': warmth,
        'sharpness': sharpness,
        'vignette': vignette,
      };
  factory ColorAdjust.fromJson(Map<String, dynamic>? j) => j == null
      ? ColorAdjust()
      : ColorAdjust(
          brightness: _d(j['brightness']),
          contrast: _d(j['contrast']),
          saturation: _d(j['saturation']),
          warmth: _d(j['warmth']),
          sharpness: _d(j['sharpness']),
          vignette: _d(j['vignette']),
        );
}

/// Per-color HSL control. Keys: red, orange(=yellow in ffmpeg), yellow, green, cyan, blue, magenta.
class HslValue {
  HslValue({this.hue = 0, this.saturation = 0, this.lightness = 0});
  double hue; // -180..180 (degrees, scaled down in ffmpeg)
  double saturation; // -100..100
  double lightness; // -100..100
  bool get isNeutral => hue == 0 && saturation == 0 && lightness == 0;
  Map<String, dynamic> toJson() => {'h': hue, 's': saturation, 'l': lightness};
  factory HslValue.fromJson(Map<String, dynamic> j) =>
      HslValue(hue: _d(j['h']), saturation: _d(j['s']), lightness: _d(j['l']));
}

const hslChannels = ['red', 'yellow', 'green', 'cyan', 'blue', 'magenta'];

// ---------------------------------------------------------------------------
// Masks, chroma key, speed, animation
// ---------------------------------------------------------------------------

enum MaskShape { linear, circle, rectangle, heart, star }

class MaskData {
  MaskData({
    required this.shape,
    this.cx = 0.5,
    this.cy = 0.5,
    this.size = 0.6,
    this.rotation = 0,
    this.feather = 0.1,
    this.invert = false,
  });
  MaskShape shape;
  double cx, cy; // centre, normalized 0..1
  double size; // 0..1 of the short side
  double rotation; // degrees
  double feather; // 0..1
  bool invert;

  Map<String, dynamic> toJson() =>
      {'shape': shape.name, 'cx': cx, 'cy': cy, 'size': size, 'rotation': rotation, 'feather': feather, 'invert': invert};
  factory MaskData.fromJson(Map<String, dynamic> j) => MaskData(
        shape: MaskShape.values.byName(j['shape'] as String),
        cx: _d(j['cx'], .5),
        cy: _d(j['cy'], .5),
        size: _d(j['size'], .6),
        rotation: _d(j['rotation']),
        feather: _d(j['feather'], .1),
        invert: _b(j['invert']),
      );
}

class ChromaKey {
  ChromaKey({this.color = 0xFF00FF00, this.similarity = 0.25, this.smoothness = 0.08});
  int color;
  double similarity; // 0.01..1
  double smoothness; // 0..1
  Map<String, dynamic> toJson() => {'color': color, 'similarity': similarity, 'smoothness': smoothness};
  factory ChromaKey.fromJson(Map<String, dynamic> j) => ChromaKey(
        color: _i(j['color'], 0xFF00FF00),
        similarity: _d(j['similarity'], .25),
        smoothness: _d(j['smoothness'], .08),
      );
}

/// A point on a custom speed curve: [pos] in 0..1 of the clip, [speed] multiplier.
class SpeedPoint {
  SpeedPoint(this.pos, this.speed);
  double pos;
  double speed;
  Map<String, dynamic> toJson() => {'p': pos, 's': speed};
  factory SpeedPoint.fromJson(Map<String, dynamic> j) => SpeedPoint(_d(j['p']), _d(j['s'], 1));
}

/// In / out / loop animation reference (id from AnimationCatalog).
class AnimSpec {
  AnimSpec(this.id, {this.duration = 0.5});
  String id;
  double duration;
  Map<String, dynamic> toJson() => {'id': id, 'd': duration};
  static AnimSpec? fromJson(Object? j) {
    if (j == null) return null;
    final m = j as Map<String, dynamic>;
    return AnimSpec(m['id'] as String, duration: _d(m['d'], .5));
  }
}

class TransitionSpec {
  TransitionSpec(this.id, {this.duration = 0.5});
  String id;
  double duration;
  Map<String, dynamic> toJson() => {'id': id, 'd': duration};
  static TransitionSpec? fromJson(Object? j) {
    if (j == null) return null;
    final m = j as Map<String, dynamic>;
    return TransitionSpec(m['id'] as String, duration: _d(m['d'], .5));
  }
}

/// Region (normalized) to remove with FFmpeg's delogo inpainting.
class NRect {
  NRect(this.x, this.y, this.w, this.h);
  double x, y, w, h;
  Rect toRect(double width, double height) => Rect.fromLTWH(x * width, y * height, w * width, h * height);
  Map<String, dynamic> toJson() => {'x': x, 'y': y, 'w': w, 'h': h};
  static NRect? fromJson(Object? j) {
    if (j == null) return null;
    final m = j as Map<String, dynamic>;
    return NRect(_d(m['x']), _d(m['y']), _d(m['w'], 1), _d(m['h'], 1));
  }
}

// ---------------------------------------------------------------------------
// Clips
// ---------------------------------------------------------------------------

enum MediaKind { video, image }

/// A piece of visual media on the main track or inside a PIP overlay.
class MediaClip {
  MediaClip({
    required this.id,
    required this.path,
    required this.kind,
    required this.sourceDuration,
    this.width = 1080,
    this.height = 1920,
    this.hasAudio = false,
    double? trimStart,
    double? trimEnd,
    this.speed = 1,
    List<SpeedPoint>? curve,
    this.volume = 1,
    this.reversed = false,
    this.crop,
    this.rotation = 0,
    this.flipH = false,
    this.flipV = false,
    this.filterId,
    this.filterIntensity = 1,
    ColorAdjust? adjust,
    Map<String, HslValue>? hsl,
    this.mask,
    this.chroma,
    this.transition,
    this.animIn,
    this.animOut,
    this.stabilized = false,
    this.smoothSlowmo = false,
    this.enhanced = false,
    this.removeRegion,
    this.voiceEnhance = false,
    this.voiceEffect,
    this.originalPath,
  })  : trimStart = trimStart ?? 0,
        trimEnd = trimEnd ?? sourceDuration,
        curve = curve ?? [],
        adjust = adjust ?? ColorAdjust(),
        hsl = hsl ?? {};

  String id;

  /// Path actually used for preview/export. Processing tools (reverse,
  /// stabilize, enhance, object removal…) write a new file and swap this.
  String path;

  /// The untouched import, so processing can be re-done or undone.
  String? originalPath;
  MediaKind kind;
  double sourceDuration; // seconds (images: the length chosen on the timeline)
  int width, height;
  bool hasAudio;
  double trimStart, trimEnd; // in source seconds
  double speed; // 0.2..100
  List<SpeedPoint> curve; // empty = constant speed
  double volume; // 0..2
  bool reversed;
  NRect? crop; // normalized crop window
  int rotation; // 0, 90, 180, 270
  bool flipH, flipV;
  String? filterId;
  double filterIntensity;
  ColorAdjust adjust;
  Map<String, HslValue> hsl;
  MaskData? mask;
  ChromaKey? chroma;
  TransitionSpec? transition; // transition into the NEXT clip
  AnimSpec? animIn, animOut;
  bool stabilized, smoothSlowmo, enhanced;
  NRect? removeRegion;
  bool voiceEnhance;
  String? voiceEffect;

  bool get isImage => kind == MediaKind.image;
  double get trimmedSource => (trimEnd - trimStart).clamp(0.05, 1e9);

  /// Average speed, taking the custom curve into account.
  double get effectiveSpeed {
    if (curve.length < 2) return speed;
    // Time on timeline = ∫ 1/speed(p) dp * trimmedSource ; approximate.
    // Must match the export, which renders curves as [curveSegments] constant-speed parts.
    double inv = 0;
    const steps = curveSegments;
    for (var k = 0; k < steps; k++) {
      inv += 1 / speedAt((k + .5) / steps).clamp(0.1, 100.0);
    }
    return steps / inv;
  }

  /// Speed multiplier at position [p] (0..1) using linear interpolation over the curve.
  double speedAt(double p) {
    if (curve.length < 2) return speed;
    final pts = [...curve]..sort((a, b) => a.pos.compareTo(b.pos));
    if (p <= pts.first.pos) return pts.first.speed;
    for (var i = 0; i < pts.length - 1; i++) {
      final a = pts[i], b = pts[i + 1];
      if (p <= b.pos) {
        final f = (p - a.pos) / (b.pos - a.pos == 0 ? 1 : b.pos - a.pos);
        return a.speed + (b.speed - a.speed) * f;
      }
    }
    return pts.last.speed;
  }

  static const curveSegments = 8;

  /// Source offset (seconds from trimStart) shown at [local] timeline seconds into the clip.
  double sourceOffsetAt(double local) {
    if (curve.length < 2) return local * speed;
    final seg = trimmedSource / curveSegments;
    var t = local;
    for (var i = 0; i < curveSegments; i++) {
      final s = speedAt((i + .5) / curveSegments).clamp(0.1, 100.0);
      final segDur = seg / s;
      if (t <= segDur) return i * seg + t * s;
      t -= segDur;
    }
    return trimmedSource;
  }

  /// Inverse of [sourceOffsetAt].
  double localAtSourceOffset(double src) {
    if (curve.length < 2) return src / speed;
    final seg = trimmedSource / curveSegments;
    var acc = 0.0;
    for (var i = 0; i < curveSegments; i++) {
      final s = speedAt((i + .5) / curveSegments).clamp(0.1, 100.0);
      if (src <= (i + 1) * seg) return acc + (src - i * seg) / s;
      acc += seg / s;
    }
    return acc;
  }

  /// Speed at timeline [local] position (for preview playback rate).
  double speedAtLocal(double local) {
    if (curve.length < 2) return speed;
    final p = (sourceOffsetAt(local) / trimmedSource).clamp(0.0, 0.999);
    final i = (p * curveSegments).floor();
    return speedAt((i + .5) / curveSegments).clamp(0.1, 100.0);
  }

  /// Duration of this clip on the timeline.
  double get duration => trimmedSource / effectiveSpeed;

  Map<String, dynamic> toJson() => {
        'id': id,
        'path': path,
        'originalPath': originalPath,
        'kind': kind.name,
        'sourceDuration': sourceDuration,
        'width': width,
        'height': height,
        'hasAudio': hasAudio,
        'trimStart': trimStart,
        'trimEnd': trimEnd,
        'speed': speed,
        'curve': curve.map((e) => e.toJson()).toList(),
        'volume': volume,
        'reversed': reversed,
        'crop': crop?.toJson(),
        'rotation': rotation,
        'flipH': flipH,
        'flipV': flipV,
        'filterId': filterId,
        'filterIntensity': filterIntensity,
        'adjust': adjust.toJson(),
        'hsl': hsl.map((k, v) => MapEntry(k, v.toJson())),
        'mask': mask?.toJson(),
        'chroma': chroma?.toJson(),
        'transition': transition?.toJson(),
        'animIn': animIn?.toJson(),
        'animOut': animOut?.toJson(),
        'stabilized': stabilized,
        'smoothSlowmo': smoothSlowmo,
        'enhanced': enhanced,
        'removeRegion': removeRegion?.toJson(),
        'voiceEnhance': voiceEnhance,
        'voiceEffect': voiceEffect,
      };

  factory MediaClip.fromJson(Map<String, dynamic> j) => MediaClip(
        id: j['id'] as String,
        path: j['path'] as String,
        originalPath: j['originalPath'] as String?,
        kind: MediaKind.values.byName(j['kind'] as String),
        sourceDuration: _d(j['sourceDuration'], 3),
        width: _i(j['width'], 1080),
        height: _i(j['height'], 1920),
        hasAudio: _b(j['hasAudio']),
        trimStart: _d(j['trimStart']),
        trimEnd: _d(j['trimEnd'], _d(j['sourceDuration'], 3)),
        speed: _d(j['speed'], 1),
        curve: ((j['curve'] as List?) ?? []).map((e) => SpeedPoint.fromJson(e as Map<String, dynamic>)).toList(),
        volume: _d(j['volume'], 1),
        reversed: _b(j['reversed']),
        crop: NRect.fromJson(j['crop']),
        rotation: _i(j['rotation']),
        flipH: _b(j['flipH']),
        flipV: _b(j['flipV']),
        filterId: j['filterId'] as String?,
        filterIntensity: _d(j['filterIntensity'], 1),
        adjust: ColorAdjust.fromJson(j['adjust'] as Map<String, dynamic>?),
        hsl: ((j['hsl'] as Map<String, dynamic>?) ?? {})
            .map((k, v) => MapEntry(k, HslValue.fromJson(v as Map<String, dynamic>))),
        mask: j['mask'] == null ? null : MaskData.fromJson(j['mask'] as Map<String, dynamic>),
        chroma: j['chroma'] == null ? null : ChromaKey.fromJson(j['chroma'] as Map<String, dynamic>),
        transition: TransitionSpec.fromJson(j['transition']),
        animIn: AnimSpec.fromJson(j['animIn']),
        animOut: AnimSpec.fromJson(j['animOut']),
        stabilized: _b(j['stabilized']),
        smoothSlowmo: _b(j['smoothSlowmo']),
        enhanced: _b(j['enhanced']),
        removeRegion: NRect.fromJson(j['removeRegion']),
        voiceEnhance: _b(j['voiceEnhance']),
        voiceEffect: j['voiceEffect'] as String?,
      );
}

// ---------------------------------------------------------------------------
// Overlays (PIP, text, stickers, paint) – free-positioned layers
// ---------------------------------------------------------------------------

enum OverlayKind { pip, text, sticker, doodle }

/// Transform state at a moment. Also used as a keyframe ([time] relative to overlay start).
class Keyframe {
  Keyframe({this.time = 0, this.x = .5, this.y = .5, this.scale = 1, this.rotation = 0, this.opacity = 1});
  double time;
  double x, y; // centre in canvas, normalized 0..1
  double scale; // relative to base size
  double rotation; // degrees
  double opacity; // 0..1

  Keyframe copy({double? time}) =>
      Keyframe(time: time ?? this.time, x: x, y: y, scale: scale, rotation: rotation, opacity: opacity);

  static Keyframe lerp(Keyframe a, Keyframe b, double f) => Keyframe(
        time: a.time + (b.time - a.time) * f,
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
        scale: a.scale + (b.scale - a.scale) * f,
        rotation: a.rotation + (b.rotation - a.rotation) * f,
        opacity: a.opacity + (b.opacity - a.opacity) * f,
      );

  Map<String, dynamic> toJson() => {'t': time, 'x': x, 'y': y, 's': scale, 'r': rotation, 'o': opacity};
  factory Keyframe.fromJson(Map<String, dynamic> j) => Keyframe(
        time: _d(j['t']),
        x: _d(j['x'], .5),
        y: _d(j['y'], .5),
        scale: _d(j['s'], 1),
        rotation: _d(j['r']),
        opacity: _d(j['o'], 1),
      );
}

enum TextAlignX { left, center, right }

class TextData {
  TextData({
    this.text = 'Nurpro',
    this.fontFamily = 'sans-serif',
    this.fontSize = 48,
    this.bold = true,
    this.italic = false,
    this.color = 0xFFFFFFFF,
    this.strokeColor = 0xFF000000,
    this.strokeWidth = 0,
    this.shadow = false,
    this.shadowColor = 0xAA000000,
    this.bgColor = 0x00000000,
    this.align = TextAlignX.center,
    this.letterSpacing = 0,
    this.lineHeight = 1.2,
    this.textAnimId,
    this.isCaption = false,
  });
  String text;
  String fontFamily;
  double fontSize; // logical px on a 1080-wide canvas
  bool bold, italic;
  int color, strokeColor;
  double strokeWidth;
  bool shadow;
  int shadowColor;
  int bgColor;
  TextAlignX align;
  double letterSpacing, lineHeight;
  String? textAnimId; // typewriter etc. (preview + rasterized at export)
  bool isCaption;

  Map<String, dynamic> toJson() => {
        'text': text,
        'fontFamily': fontFamily,
        'fontSize': fontSize,
        'bold': bold,
        'italic': italic,
        'color': color,
        'strokeColor': strokeColor,
        'strokeWidth': strokeWidth,
        'shadow': shadow,
        'shadowColor': shadowColor,
        'bgColor': bgColor,
        'align': align.name,
        'letterSpacing': letterSpacing,
        'lineHeight': lineHeight,
        'textAnimId': textAnimId,
        'isCaption': isCaption,
      };
  factory TextData.fromJson(Map<String, dynamic> j) => TextData(
        text: j['text'] as String? ?? '',
        fontFamily: j['fontFamily'] as String? ?? 'sans-serif',
        fontSize: _d(j['fontSize'], 48),
        bold: _b(j['bold'], true),
        italic: _b(j['italic']),
        color: _i(j['color'], 0xFFFFFFFF),
        strokeColor: _i(j['strokeColor'], 0xFF000000),
        strokeWidth: _d(j['strokeWidth']),
        shadow: _b(j['shadow']),
        shadowColor: _i(j['shadowColor'], 0xAA000000),
        bgColor: _i(j['bgColor'], 0),
        align: TextAlignX.values.byName(j['align'] as String? ?? 'center'),
        letterSpacing: _d(j['letterSpacing']),
        lineHeight: _d(j['lineHeight'], 1.2),
        textAnimId: j['textAnimId'] as String?,
        isCaption: _b(j['isCaption']),
      );
}

class OverlayItem {
  OverlayItem({
    required this.id,
    required this.kind,
    required this.start,
    required this.duration,
    this.layer = 0,
    Keyframe? base,
    List<Keyframe>? keyframes,
    this.animIn,
    this.animOut,
    this.animLoop,
    this.clip,
    this.text,
    this.imagePath,
    this.emoji,
    this.isGif = false,
    this.blend = 'normal',
  })  : base = base ?? Keyframe(),
        keyframes = keyframes ?? [];

  String id;
  OverlayKind kind;
  double start;
  double duration;
  int layer; // draw order (higher = on top)
  Keyframe base; // static transform when there are no keyframes
  List<Keyframe> keyframes; // sorted by time
  AnimSpec? animIn, animOut, animLoop;
  MediaClip? clip; // PIP media
  TextData? text;
  String? imagePath; // sticker image / gif / doodle PNG
  String? emoji;
  bool isGif;
  String blend; // normal / screen / multiply / overlay (PIP)

  double get end => start + duration;

  /// Transform at time [t] relative to the overlay start (keyframes interpolated).
  Keyframe transformAt(double t) {
    if (keyframes.isEmpty) return base;
    if (t <= keyframes.first.time) return keyframes.first;
    if (t >= keyframes.last.time) return keyframes.last;
    for (var i = 0; i < keyframes.length - 1; i++) {
      final a = keyframes[i], b = keyframes[i + 1];
      if (t <= b.time) {
        final span = b.time - a.time;
        return Keyframe.lerp(a, b, span <= 0 ? 0 : (t - a.time) / span);
      }
    }
    return keyframes.last;
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'kind': kind.name,
        'start': start,
        'duration': duration,
        'layer': layer,
        'base': base.toJson(),
        'keyframes': keyframes.map((e) => e.toJson()).toList(),
        'animIn': animIn?.toJson(),
        'animOut': animOut?.toJson(),
        'animLoop': animLoop?.toJson(),
        'clip': clip?.toJson(),
        'text': text?.toJson(),
        'imagePath': imagePath,
        'emoji': emoji,
        'isGif': isGif,
        'blend': blend,
      };

  factory OverlayItem.fromJson(Map<String, dynamic> j) => OverlayItem(
        id: j['id'] as String,
        kind: OverlayKind.values.byName(j['kind'] as String),
        start: _d(j['start']),
        duration: _d(j['duration'], 3),
        layer: _i(j['layer']),
        base: Keyframe.fromJson(j['base'] as Map<String, dynamic>),
        keyframes: ((j['keyframes'] as List?) ?? []).map((e) => Keyframe.fromJson(e as Map<String, dynamic>)).toList(),
        animIn: AnimSpec.fromJson(j['animIn']),
        animOut: AnimSpec.fromJson(j['animOut']),
        animLoop: AnimSpec.fromJson(j['animLoop']),
        clip: j['clip'] == null ? null : MediaClip.fromJson(j['clip'] as Map<String, dynamic>),
        text: j['text'] == null ? null : TextData.fromJson(j['text'] as Map<String, dynamic>),
        imagePath: j['imagePath'] as String?,
        emoji: j['emoji'] as String?,
        isGif: _b(j['isGif']),
        blend: j['blend'] as String? ?? 'normal',
      );
}

// ---------------------------------------------------------------------------
// Audio
// ---------------------------------------------------------------------------

enum AudioKind { music, sfx, voiceover, tts, extracted }

class AudioClip {
  AudioClip({
    required this.id,
    required this.path,
    required this.kind,
    required this.start,
    required this.sourceDuration,
    this.title = '',
    double? trimStart,
    double? trimEnd,
    this.volume = 1,
    this.fadeIn = 0,
    this.fadeOut = 0,
    this.voiceEffect,
    this.enhance = false,
  })  : trimStart = trimStart ?? 0,
        trimEnd = trimEnd ?? sourceDuration;

  String id;
  String path;
  AudioKind kind;
  String title;
  double start; // timeline seconds
  double sourceDuration;
  double trimStart, trimEnd;
  double volume; // 0..2
  double fadeIn, fadeOut; // seconds
  String? voiceEffect; // id in VoiceEffects
  bool enhance; // noise reduction + clarity

  double get duration => (trimEnd - trimStart).clamp(0.05, 1e9);
  double get end => start + duration;

  Map<String, dynamic> toJson() => {
        'id': id,
        'path': path,
        'kind': kind.name,
        'title': title,
        'start': start,
        'sourceDuration': sourceDuration,
        'trimStart': trimStart,
        'trimEnd': trimEnd,
        'volume': volume,
        'fadeIn': fadeIn,
        'fadeOut': fadeOut,
        'voiceEffect': voiceEffect,
        'enhance': enhance,
      };
  factory AudioClip.fromJson(Map<String, dynamic> j) => AudioClip(
        id: j['id'] as String,
        path: j['path'] as String,
        kind: AudioKind.values.byName(j['kind'] as String),
        title: j['title'] as String? ?? '',
        start: _d(j['start']),
        sourceDuration: _d(j['sourceDuration'], 1),
        trimStart: _d(j['trimStart']),
        trimEnd: _d(j['trimEnd'], _d(j['sourceDuration'], 1)),
        volume: _d(j['volume'], 1),
        fadeIn: _d(j['fadeIn']),
        fadeOut: _d(j['fadeOut']),
        voiceEffect: j['voiceEffect'] as String?,
        enhance: _b(j['enhance']),
      );
}

// ---------------------------------------------------------------------------
// Timeline effects (applied to the composed video in a time range)
// ---------------------------------------------------------------------------

class EffectClip {
  EffectClip({required this.id, required this.effectId, required this.start, required this.duration, this.intensity = .6});
  String id;
  String effectId;
  double start, duration;
  double intensity; // 0..1
  double get end => start + duration;
  Map<String, dynamic> toJson() =>
      {'id': id, 'effectId': effectId, 'start': start, 'duration': duration, 'intensity': intensity};
  factory EffectClip.fromJson(Map<String, dynamic> j) => EffectClip(
        id: j['id'] as String,
        effectId: j['effectId'] as String,
        start: _d(j['start']),
        duration: _d(j['duration'], 2),
        intensity: _d(j['intensity'], .6),
      );
}

// ---------------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------------

class Project {
  Project({
    required this.id,
    required this.name,
    DateTime? createdAt,
    DateTime? updatedAt,
    this.ratio = CanvasRatio.r9x16,
    CanvasBackground? background,
    List<MediaClip>? clips,
    List<OverlayItem>? overlays,
    List<AudioClip>? audio,
    List<EffectClip>? effects,
    List<double>? beats,
    List<double>? markers,
    this.thumbnailPath,
    this.mainVolume = 1,
  })  : createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now(),
        background = background ?? CanvasBackground(),
        clips = clips ?? [],
        overlays = overlays ?? [],
        audio = audio ?? [],
        effects = effects ?? [],
        beats = beats ?? [],
        markers = markers ?? [];

  String id;
  String name;
  DateTime createdAt, updatedAt;
  CanvasRatio ratio;
  CanvasBackground background;
  List<MediaClip> clips; // main track, played sequentially
  List<OverlayItem> overlays;
  List<AudioClip> audio;
  List<EffectClip> effects;
  List<double> beats; // auto-beat markers (timeline seconds)
  List<double> markers; // highlight markers from AI cut
  String? thumbnailPath;
  double mainVolume;

  /// Start time of each main clip on the timeline, accounting for transition overlap.
  List<double> clipStarts() {
    final starts = <double>[];
    var t = 0.0;
    for (var i = 0; i < clips.length; i++) {
      starts.add(t);
      t += clips[i].duration;
      if (i < clips.length - 1) t -= transitionOverlap(i);
    }
    return starts;
  }

  /// Overlap (seconds) of the transition between clip [i] and [i+1].
  double transitionOverlap(int i) {
    final tr = clips[i].transition;
    if (tr == null || i >= clips.length - 1) return 0;
    final maxD = [clips[i].duration, clips[i + 1].duration].reduce((a, b) => a < b ? a : b) * 0.45;
    return tr.duration.clamp(0.1, maxD < 0.1 ? 0.1 : maxD);
  }

  double get mainDuration {
    if (clips.isEmpty) return 0;
    final s = clipStarts();
    return s.last + clips.last.duration;
  }

  /// Total length: main track, but also any overlay/audio running past it.
  double get duration {
    var d = mainDuration;
    for (final o in overlays) {
      if (o.end > d) d = o.end;
    }
    return d;
  }

  /// Index of the main clip under timeline time [t] (or -1).
  int clipIndexAt(double t) {
    final s = clipStarts();
    for (var i = clips.length - 1; i >= 0; i--) {
      if (t >= s[i]) return t < s[i] + clips[i].duration ? i : (i == clips.length - 1 ? i : -1);
    }
    return clips.isEmpty ? -1 : 0;
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'createdAt': createdAt.toIso8601String(),
        'updatedAt': updatedAt.toIso8601String(),
        'ratio': ratio.name,
        'background': background.toJson(),
        'clips': clips.map((e) => e.toJson()).toList(),
        'overlays': overlays.map((e) => e.toJson()).toList(),
        'audio': audio.map((e) => e.toJson()).toList(),
        'effects': effects.map((e) => e.toJson()).toList(),
        'beats': beats,
        'markers': markers,
        'thumbnailPath': thumbnailPath,
        'mainVolume': mainVolume,
      };

  factory Project.fromJson(Map<String, dynamic> j) => Project(
        id: j['id'] as String,
        name: j['name'] as String? ?? 'Project',
        createdAt: DateTime.tryParse(j['createdAt'] as String? ?? ''),
        updatedAt: DateTime.tryParse(j['updatedAt'] as String? ?? ''),
        ratio: CanvasRatio.values.byName(j['ratio'] as String? ?? 'r9x16'),
        background: CanvasBackground.fromJson((j['background'] as Map<String, dynamic>?) ?? {}),
        clips: ((j['clips'] as List?) ?? []).map((e) => MediaClip.fromJson(e as Map<String, dynamic>)).toList(),
        overlays:
            ((j['overlays'] as List?) ?? []).map((e) => OverlayItem.fromJson(e as Map<String, dynamic>)).toList(),
        audio: ((j['audio'] as List?) ?? []).map((e) => AudioClip.fromJson(e as Map<String, dynamic>)).toList(),
        effects: ((j['effects'] as List?) ?? []).map((e) => EffectClip.fromJson(e as Map<String, dynamic>)).toList(),
        beats: ((j['beats'] as List?) ?? []).map((e) => (e as num).toDouble()).toList(),
        markers: ((j['markers'] as List?) ?? []).map((e) => (e as num).toDouble()).toList(),
        thumbnailPath: j['thumbnailPath'] as String?,
        mainVolume: _d(j['mainVolume'], 1),
      );
}
