// Turns a Project into a single FFmpeg command (one filter_complex graph).
//
// Pure Dart with no Flutter/plugin imports so it can be unit-tested and the
// generated graph can be checked with a desktop ffmpeg (see test/).
//
// Graph outline:
//   main clips  ─► per-clip chain (trim/speed/crop/rotate/look/fit/mask/anim)
//               ─► xfade / concat chain ─► timeline effects ─► overlays
//               ─► watermark ─► [vout]
//   clip audio  ─► acrossfade / concat ─┐
//   audio clips ─► fx/fade/delay ───────┴► amix ─► limiter ─► [aout]
import 'dart:math' as math;

import '../../data/catalogs/animations.dart';
import '../../data/catalogs/audio_catalog.dart';
import '../../data/catalogs/effects.dart';
import '../../data/models/project.dart';
import '../media/look.dart';

class ExportSettings {
  const ExportSettings({required this.shortSide, required this.fps, required this.watermark, required this.outPath});
  final int shortSide; // 480, 720, 1080, 1440, 2160
  final int fps;
  final bool watermark;
  final String outPath;

  /// Target video bitrate in kbit/s.
  int get videoKbps {
    const base = {480: 2500, 720: 5000, 1080: 10000, 1440: 16000, 2160: 35000};
    final fpsFactor = switch (fps) { 24 => .85, 25 => .88, 30 => 1.0, 50 => 1.4, _ => 1.5 };
    return ((base[shortSide] ?? 10000) * fpsFactor).round();
  }

  static const audioKbps = 192;

  /// Estimated output size in bytes for [seconds] of video.
  int estimateBytes(double seconds) => ((videoKbps + audioKbps) * 1000 / 8 * seconds * 1.02).round();
}

/// A mask image the caller must render (white = visible) before running FFmpeg.
class MaskRequest {
  MaskRequest(this.path, this.width, this.height, this.mask);
  final String path;
  final int width, height;
  final MaskData mask;
}

class BuiltCommand {
  BuiltCommand(this.args, this.duration, this.masks, {List<String>? softwareArgs}) : softwareArgs = softwareArgs ?? args;

  /// Preferred command: hardware H.264 encoder (MediaCodec) — several times faster.
  final List<String> args;

  /// Fallback command with the software x264 encoder, for devices whose
  /// MediaCodec encoder rejects the settings.
  final List<String> softwareArgs;
  final double duration;
  final List<MaskRequest> masks;
}

/// Base pixel size conventions shared with the preview (fractions of canvas width).
class OverlaySizing {
  static const pipWidth = 0.6;
  static const imageStickerWidth = 0.35;
  static const emojiSize = 160 / 1080; // emoji glyph box
}

class CompositionBuilder {
  CompositionBuilder({
    required this.project,
    required this.settings,
    required this.overlayImages,
    required this.workDir,
    this.watermarkPath,
    this.assetResolver,
  });

  final Project project;
  final ExportSettings settings;

  /// Rasterized PNG for every text / emoji sticker overlay, keyed by overlay id.
  /// Image & GIF stickers use their own [OverlayItem.imagePath].
  final Map<String, String> overlayImages;
  final String workDir;
  final String? watermarkPath;

  /// Maps bundled asset paths (assets/...) to real files (they are copied out first).
  final String Function(String path)? assetResolver;

  late final int W, H, fps;
  final _inputs = <String>[];
  final _graph = <String>[];
  final _masks = <MaskRequest>[];
  var _label = 0;

  String _newLabel(String p) => '$p${_label++}';
  static String n(double v) => v.toStringAsFixed(4);
  static String hex(int argb) => '0x${(argb & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';

  int _addInput(List<String> opts, String path) {
    _inputs.addAll([...opts, '-i', path]);
    return (_inputs.where((e) => e == '-i').length) - 1;
  }

  String _res(String p) => assetResolver?.call(p) ?? p;

  BuiltCommand build() {
    final (w, h) = project.ratio.sizeFor(settings.shortSide);
    W = w;
    H = h;
    fps = settings.fps;
    final total = math.max(project.duration, 0.5);

    // ------------------------------------------------------------ main track
    String video;
    String audio;
    if (project.clips.isEmpty) {
      video = _newLabel('v');
      _graph.add('color=c=${hex(project.background.color)}:s=${W}x$H:r=$fps:d=${n(total)},format=yuv420p[$video]');
      audio = _newLabel('a');
      _graph.add('anullsrc=r=44100:cl=stereo,atrim=duration=${n(total)}[$audio]');
    } else {
      final vParts = <String>[];
      final aParts = <String>[];
      for (final c in project.clips) {
        final (v, a) = _mainClip(c);
        vParts.add(v);
        aParts.add(a);
      }
      (video, audio) = _joinClips(vParts, aParts);
    }

    // Extend the main track if overlays run past it.
    final extra = total - project.mainDuration;
    if (extra > 0.05 && project.clips.isNotEmpty) {
      final v2 = _newLabel('v');
      _graph.add('[$video]tpad=stop_mode=add:stop_duration=${n(extra)}:color=${hex(project.background.color)}[$v2]');
      video = v2;
    }

    // ------------------------------------------------------------- effects
    for (final e in project.effects) {
      final def = EffectCatalog.byId(e.effectId);
      if (def == null || e.duration <= 0) continue;
      final a = _newLabel('fa'), b = _newLabel('fb'), fx = _newLabel('fx'), out = _newLabel('v');
      _graph.add('[$video]split[$a][$b]');
      _graph.add('[$b]trim=start=${n(e.start)}:end=${n(e.end)},setpts=PTS-STARTPTS,'
          '${def.ffmpeg(e.intensity, W, H)},scale=$W:$H,setsar=1,format=yuv420p,setpts=PTS+${n(e.start)}/TB[$fx]');
      _graph.add("[$a][$fx]overlay=eof_action=pass:enable='between(t,${n(e.start)},${n(e.end)})'[$out]");
      video = out;
    }

    // ------------------------------------------------------------- overlays
    final extraAudio = <String>[];
    final overlays = [...project.overlays]..sort((a, b) => a.layer.compareTo(b.layer));
    for (final o in overlays) {
      final r = _overlay(video, o, total);
      if (r == null) continue;
      video = r.$1;
      if (r.$2 != null) extraAudio.add(r.$2!);
    }

    // ------------------------------------------------------------ watermark
    if (settings.watermark && watermarkPath != null) {
      final idx = _addInput(['-loop', '1', '-framerate', '$fps', '-t', n(total)], watermarkPath!);
      final wm = _newLabel('wm'), out = _newLabel('v');
      final ww = (W * 0.24).round();
      _graph.add('[$idx:v]scale=$ww:-1,format=rgba,colorchannelmixer=aa=0.85[$wm]');
      _graph.add('[$video][$wm]overlay=x=W-w-${(W * 0.03).round()}:y=H-h-${(W * 0.04).round()}:shortest=1[$out]');
      video = out;
    }

    final vout = _newLabel('vout');
    _graph.add('[$video]fps=$fps,format=yuv420p,trim=duration=${n(total)}[$vout]');

    // ---------------------------------------------------------------- audio
    final mainPadded = _newLabel('a');
    _graph.add('[$audio]apad=whole_dur=${n(total)}[$mainPadded]');
    final mixInputs = <String>[mainPadded, ...extraAudio];
    for (final a in project.audio) {
      mixInputs.add(_audioClip(a));
    }
    final aout = _newLabel('aout');
    if (mixInputs.length == 1) {
      _graph.add('[$mainPadded]atrim=duration=${n(total)},alimiter=limit=0.95:level=0[$aout]');
    } else {
      _graph.add('${mixInputs.map((e) => '[$e]').join()}amix=inputs=${mixInputs.length}:duration=first:normalize=0,'
          'atrim=duration=${n(total)},alimiter=limit=0.95:level=0[$aout]');
    }

    final kbps = settings.videoKbps;
    List<String> command(List<String> videoCodec) => <String>[
          ..._inputs,
          '-filter_complex', _graph.join(';'),
          '-map', '[$vout]', '-map', '[$aout]',
          ...videoCodec,
          '-b:v', '${kbps}k',
          '-pix_fmt', 'yuv420p', '-r', '$fps',
          '-c:a', 'aac', '-b:a', '${ExportSettings.audioKbps}k', '-ar', '44100',
          '-movflags', '+faststart',
          '-t', n(total),
          settings.outPath,
        ];
    final args = command(['-c:v', 'h264_mediacodec', '-g', '$fps']);
    final softwareArgs = command([
      '-c:v', 'libx264', '-preset', 'superfast',
      '-maxrate', '${(kbps * 1.5).round()}k', '-bufsize', '${kbps * 2}k',
    ]);
    return BuiltCommand(args, total, _masks, softwareArgs: softwareArgs);
  }

  // ===================================================================
  // Main clips
  // ===================================================================

  /// Fitted (even) size of a clip inside a box, keeping aspect.
  static (int, int) fit(double cw, double ch, double bw, double bh) {
    final s = math.min(bw / cw, bh / ch);
    int even(double v) => math.max(2, (v / 2).floor() * 2);
    return (even(cw * s), even(ch * s));
  }

  /// Display size of a clip after crop & rotation.
  static (double, double) displaySize(MediaClip c) {
    var w = c.width.toDouble(), h = c.height.toDouble();
    if (c.crop != null) {
      w *= c.crop!.w;
      h *= c.crop!.h;
    }
    if (c.rotation % 180 == 90) return (h, w);
    return (w, h);
  }

  List<String> _inputOptsFor(MediaClip c) {
    if (c.isImage) {
      return ['-loop', '1', '-framerate', '$fps', '-t', n(c.trimmedSource + 0.1)];
    }
    return ['-ss', n(c.trimStart), '-t', n(c.trimmedSource)];
  }

  /// Video filters shared by main clips and PIP (speed, crop, rotation, flip, look).
  /// Returns a list of (segment chain) — more than one when a speed curve is used.
  String _speedVideo(MediaClip c, String inLabel) {
    if (c.isImage) {
      return '[$inLabel]setpts=PTS-STARTPTS,trim=duration=${n(c.duration)}';
    }
    if (c.curve.length < 2) {
      return '[$inLabel]setpts=(PTS-STARTPTS)/${n(c.speed)}';
    }
    // Speed curve: cut the source into segments, each with its own speed.
    const segs = 8;
    final seg = c.trimmedSource / segs;
    final labels = <String>[];
    final splitOut = List.generate(segs, (_) => _newLabel('sp'));
    _graph.add('[$inLabel]split=$segs${splitOut.map((e) => '[$e]').join()}');
    for (var i = 0; i < segs; i++) {
      final s = c.speedAt((i + .5) / segs).clamp(0.1, 100.0);
      final l = _newLabel('sg');
      _graph.add('[${splitOut[i]}]trim=start=${n(i * seg)}:end=${n((i + 1) * seg)},setpts=(PTS-STARTPTS)/${n(s)}[$l]');
      labels.add(l);
    }
    final joined = _newLabel('cv');
    _graph.add('${labels.map((e) => '[$e]').join()}concat=n=$segs:v=1:a=0[$joined]');
    return '[$joined]null';
  }

  static List<String> atempoChain(double speed) {
    final out = <String>[];
    var s = speed;
    while (s < 0.5) {
      out.add('atempo=0.5');
      s /= 0.5;
    }
    while (s > 100) {
      out.add('atempo=100');
      s /= 100;
    }
    if ((s - 1).abs() > 1e-3) out.add('atempo=${n(s)}');
    return out;
  }

  String _geometryAndLook(MediaClip c) {
    final f = <String>[];
    if (c.crop != null) {
      final r = c.crop!;
      f.add('crop=w=iw*${n(r.w)}:h=ih*${n(r.h)}:x=iw*${n(r.x)}:y=ih*${n(r.y)}');
    }
    switch (c.rotation % 360) {
      case 90:
        f.add('transpose=1');
      case 180:
        f.add('hflip,vflip');
      case 270:
        f.add('transpose=2');
    }
    if (c.flipH) f.add('hflip');
    if (c.flipV) f.add('vflip');
    final look = Look.ofClip(c);
    if (!look.isNeutral) {
      final s = look.toFfmpeg();
      if (s.isNotEmpty) f.add(s);
    }
    return f.isEmpty ? '' : ',${f.join(',')}';
  }

  (String, String) _mainClip(MediaClip c) {
    final idx = _addInput(_inputOptsFor(c), _res(c.path));
    final d = c.duration;
    final (dw, dh) = displaySize(c);
    final (fw, fh) = fit(dw, dh, W.toDouble(), H.toDouble());

    // Foreground
    final fg = _newLabel('fg');
    _graph.add('${_speedVideo(c, '$idx:v')}${_geometryAndLook(c)},scale=$fw:$fh,setsar=1,fps=$fps,'
        'tpad=stop_mode=clone:stop_duration=1,trim=duration=${n(d)},setpts=PTS-STARTPTS[$fg]');

    // Background for this clip
    final bg = _newLabel('bg');
    final b = project.background;
    var fgReady = fg;
    if (b.type == BackgroundType.blur) {
      final a1 = _newLabel('b1'), a2 = _newLabel('b2');
      _graph.add('[$fg]split[$a1][$a2]');
      _graph.add('[$a1]scale=$W:$H:force_original_aspect_ratio=increase,crop=$W:$H,'
          'boxblur=${math.max(2, b.blur.round())}:2,setsar=1[$bg]');
      fgReady = a2;
    } else if (b.type == BackgroundType.image && b.imagePath != null) {
      final bi = _addInput(['-loop', '1', '-framerate', '$fps', '-t', n(d)], _res(b.imagePath!));
      _graph.add('[$bi:v]scale=$W:$H:force_original_aspect_ratio=increase,crop=$W:$H,setsar=1,trim=duration=${n(d)}[$bg]');
    } else {
      _graph.add('color=c=${hex(b.color)}:s=${W}x$H:r=$fps:d=${n(d)}[$bg]');
    }

    // Mask
    if (c.mask != null) {
      final mp = '$workDir/mask_${c.id}.png';
      _masks.add(MaskRequest(mp, fw, fh, c.mask!));
      final mi = _addInput(['-loop', '1', '-framerate', '$fps', '-t', n(d)], mp);
      final ml = _newLabel('m'), masked = _newLabel('fgm');
      _graph.add('[$mi:v]format=gray,scale=$fw:$fh[$ml]');
      _graph.add('[$fgReady]format=rgba[${ml}c];[${ml}c][$ml]alphamerge[$masked]');
      fgReady = masked;
    }

    // Compose + in/out animation
    final v = _newLabel('cv');
    final anim = <String>[];
    final ia = AnimationCatalog.byId(c.animIn?.id);
    if (ia != null && c.animIn != null) {
      final ad = n(c.animIn!.duration.clamp(0.1, d / 2));
      anim.add('fade=t=in:st=0:d=$ad');
    }
    final oa = AnimationCatalog.byId(c.animOut?.id);
    if (oa != null && c.animOut != null) {
      final ad = c.animOut!.duration.clamp(0.1, d / 2);
      anim.add('fade=t=out:st=${n(d - ad)}:d=${n(ad)}');
    }
    var zoom = '';
    if (ia != null && ia.scale != 1 && c.animIn != null) {
      final ad = n(c.animIn!.duration.clamp(0.1, d / 2));
      zoom = "scale=w='trunc($W*(1+0.25*(1-clip(t/$ad,0,1)))/2)*2':h=-2:eval=frame,crop=$W:$H,";
    } else if (oa != null && oa.scale != 1 && c.animOut != null) {
      final ad = c.animOut!.duration.clamp(0.1, d / 2);
      zoom = "scale=w='trunc($W*(1+0.25*clip((t-${n(d - ad)})/${n(ad)},0,1))/2)*2':h=-2:eval=frame,crop=$W:$H,";
    }
    _graph.add('[$bg][$fgReady]overlay=(W-w)/2:(H-h)/2:shortest=1,$zoom'
        'setsar=1,format=yuv420p${anim.isEmpty ? '' : ',${anim.join(',')}'},settb=AVTB,fps=$fps[$v]');

    // Audio
    final a = _newLabel('ca');
    if (c.hasAudio && !c.isImage && c.volume > 0 && project.mainVolume > 0) {
      final fx = <String>['asetpts=PTS-STARTPTS'];
      if (c.curve.length >= 2) {
        fx.addAll(atempoChain(c.effectiveSpeed));
      } else {
        fx.addAll(atempoChain(c.speed));
      }
      final ve = VoiceEffects.byId(c.voiceEffect);
      if (ve != null) fx.add('aresample=44100,${ve.ffmpeg}');
      if (c.voiceEnhance) fx.add(VoiceEffects.enhanceChain);
      fx.add('volume=${n(c.volume * project.mainVolume)}');
      _graph.add('[$idx:a]${fx.join(',')},aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,'
          'apad,atrim=duration=${n(d)}[$a]');
    } else {
      _graph.add('anullsrc=r=44100:cl=stereo,atrim=duration=${n(d)},aformat=sample_fmts=fltp:channel_layouts=stereo[$a]');
    }
    return (v, a);
  }

  (String, String) _joinClips(List<String> v, List<String> a) {
    var cv = v.first, ca = a.first;
    var acc = project.clips.first.duration;
    for (var i = 1; i < v.length; i++) {
      final ov = _newLabel('jv'), oa = _newLabel('ja');
      final tr = project.clips[i - 1].transition;
      final def = TransitionCatalog.byId(tr?.id);
      if (tr != null && def != null) {
        final d = project.transitionOverlap(i - 1);
        _graph.add('[$cv][${v[i]}]xfade=transition=${def.xfade}:duration=${n(d)}:offset=${n(acc - d)}[$ov]');
        _graph.add('[$ca][${a[i]}]acrossfade=d=${n(d)}:c1=tri:c2=tri[$oa]');
        acc += project.clips[i].duration - d;
      } else {
        _graph.add('[$cv][$ca][${v[i]}][${a[i]}]concat=n=2:v=1:a=1[$ov][$oa]');
        acc += project.clips[i].duration;
      }
      cv = ov;
      ca = oa;
    }
    return (cv, ca);
  }

  // ===================================================================
  // Overlays
  // ===================================================================

  /// Piecewise-linear expression of a keyframed value in timeline time `t`.
  static String keyframeExpr(List<Keyframe> kfs, double start, double Function(Keyframe) get) {
    if (kfs.isEmpty) return '0';
    if (kfs.length == 1) return n(get(kfs.first));
    // Build from the end: if(lt(t,t1), seg0, if(lt(t,t2), seg1, ... last))
    var expr = n(get(kfs.last));
    for (var i = kfs.length - 2; i >= 0; i--) {
      final a = kfs[i], b = kfs[i + 1];
      final ta = start + a.time, tb = start + b.time;
      final span = math.max(1e-3, tb - ta);
      final va = get(a), vb = get(b);
      final seg = (va == vb) ? n(va) : '${n(va)}+${n(vb - va)}*(t-${n(ta)})/${n(span)}';
      expr = 'if(lt(t,${n(tb)}),$seg,$expr)';
    }
    final first = start + kfs.first.time;
    return 'if(lt(t,${n(first)}),${n(get(kfs.first))},$expr)';
  }

  /// Returns (new video label, optional audio label).
  (String, String?)? _overlay(String video, OverlayItem o, double total) {
    final start = o.start, dur = o.duration, end = o.end;
    String src;
    String? audioLabel;
    switch (o.kind) {
      case OverlayKind.doodle:
        if (o.imagePath == null) return null;
        final di = _addInput(['-loop', '1', '-framerate', '$fps', '-t', n(dur)], _res(o.imagePath!));
        src = '[$di:v]format=rgba,scale=$W:$H';
      case OverlayKind.text:
        final p = overlayImages[o.id];
        if (p == null) return null;
        final i = _addInput(['-loop', '1', '-framerate', '$fps', '-t', n(dur)], p);
        src = '[$i:v]format=rgba';
      case OverlayKind.sticker:
        if (o.emoji != null) {
          final p = overlayImages[o.id];
          if (p == null) return null;
          final i = _addInput(['-loop', '1', '-framerate', '$fps', '-t', n(dur)], p);
          src = '[$i:v]format=rgba';
        } else if (o.imagePath != null) {
          final opts = o.isGif ? ['-ignore_loop', '0', '-t', n(dur)] : ['-loop', '1', '-framerate', '$fps', '-t', n(dur)];
          final i = _addInput(opts, _res(o.imagePath!));
          final sw = (W * OverlaySizing.imageStickerWidth / 2).round() * 2;
          src = '[$i:v]format=rgba,scale=$sw:-1';
        } else {
          return null;
        }
      case OverlayKind.pip:
        final c = o.clip;
        if (c == null) return null;
        final i = _addInput(_inputOptsFor(c), _res(c.path));
        final (dw, dh) = displaySize(c);
        final pw = math.max(2, (W * OverlaySizing.pipWidth / 2).round() * 2);
        final ph = math.max(2, (pw * dh / dw / 2).round() * 2);
        var chain = '${_speedVideo(c, '$i:v')}${_geometryAndLook(c)},scale=$pw:$ph,setsar=1,format=rgba';
        if (c.chroma != null) {
          final k = c.chroma!;
          chain += ',chromakey=color=${hex(k.color)}:similarity=${n(k.similarity)}:blend=${n(k.smoothness)}';
        }
        final l = _newLabel('pip');
        _graph.add('$chain,trim=duration=${n(dur)}[$l]');
        var pipLabel = l;
        if (c.mask != null) {
          final mp = '$workDir/mask_${c.id}.png';
          _masks.add(MaskRequest(mp, pw, ph, c.mask!));
          final mi = _addInput(['-loop', '1', '-framerate', '$fps', '-t', n(dur)], mp);
          final ml = _newLabel('pm'), pa = _newLabel('pa'), out = _newLabel('pmo');
          // Multiply the mask with any existing alpha (e.g. from chroma key).
          _graph.add('[$mi:v]format=gray,scale=$pw:$ph[$ml]');
          _graph.add('[$pipLabel]split[$pa][${pa}x];[${pa}x]alphaextract[${pa}al];'
              '[${pa}al][$ml]blend=all_mode=multiply[${pa}m];[$pa][${pa}m]alphamerge[$out]');
          pipLabel = out;
        }
        src = '[$pipLabel]null';
        // PIP audio
        if (c.hasAudio && !c.isImage && c.volume > 0) {
          final al = _newLabel('pipa');
          final ms = (start * 1000).round();
          _graph.add('[$i:a]asetpts=PTS-STARTPTS,${[...atempoChain(c.speed), 'volume=${n(c.volume)}'].join(',')},'
              'aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=duration=${n(dur)},'
              'adelay=delays=$ms:all=1[$al]');
          audioLabel = al;
        }
    }

    // Shift overlay stream to its timeline position so `t` == timeline time.
    final chain = <String>['setpts=PTS-STARTPTS+${n(start)}/TB'];
    final kfs = o.keyframes.isEmpty ? [o.base] : o.keyframes;
    final motion = AnimationCatalog.expressions(inA: o.animIn, outA: o.animOut, loopA: o.animLoop, start: start, dur: dur);

    // Rotation (keyframes + animation)
    final rotStatic = kfs.every((k) => k.rotation == kfs.first.rotation);
    final hasRot = !(rotStatic && kfs.first.rotation == 0) || motion.rot.isNotEmpty;
    if (hasRot) {
      final r = rotStatic ? n(kfs.first.rotation) : keyframeExpr(o.keyframes, start, (k) => k.rotation);
      final rExpr = '(${motion.sum([r, ...motion.rot])})*PI/180';
      chain.add("rotate=a='$rExpr':c=none:ow='hypot(iw,ih)':oh=ow");
    }

    // Scale (keyframes × animation). Base size is already baked into the source.
    final scStatic = kfs.every((k) => k.scale == kfs.first.scale);
    if (scStatic && motion.scale.isEmpty) {
      if ((kfs.first.scale - 1).abs() > 1e-3) {
        chain.add('scale=w=trunc(iw*${n(kfs.first.scale)}/2)*2:h=-2');
      }
    } else {
      final s = scStatic ? n(kfs.first.scale) : keyframeExpr(o.keyframes, start, (k) => k.scale);
      final sExpr = motion.prod([s, ...motion.scale]);
      chain.add("scale=w='max(2,trunc(iw*($sExpr)/2)*2)':h='max(2,trunc(ih*($sExpr)/2)*2)':eval=frame");
    }

    // Opacity & fades
    final op = kfs.first.opacity.clamp(0.0, 1.0);
    if (op < 0.999) chain.add('colorchannelmixer=aa=${n(op)}');
    for (final f in motion.fades) {
      chain.add('fade=t=${f.$1}:st=${n(f.$2)}:d=${n(f.$3)}:alpha=1');
    }

    final ol = _newLabel('ov');
    _graph.add('$src,${chain.join(',')}[$ol]');

    // Position
    final posStatic = kfs.length == 1;
    final xBase = posStatic ? n(kfs.first.x) : keyframeExpr(o.keyframes, start, (k) => k.x);
    final yBase = posStatic ? n(kfs.first.y) : keyframeExpr(o.keyframes, start, (k) => k.y);
    final xExpr = '(${motion.sum([xBase, ...motion.dx])})*W-w/2';
    final yExpr = '(${motion.sum([yBase, ...motion.dy])})*H-h/2';
    final out = _newLabel('v');
    _graph.add("[$video][$ol]overlay=x='$xExpr':y='$yExpr':eof_action=pass:"
        "enable='between(t,${n(start)},${n(end)})'[$out]");
    return (out, audioLabel);
  }

  // ===================================================================
  // Audio clips
  // ===================================================================

  String _audioClip(AudioClip a) {
    final i = _addInput(['-ss', n(a.trimStart), '-t', n(a.duration)], _res(a.path));
    final fx = <String>['asetpts=PTS-STARTPTS', 'aresample=44100'];
    final ve = VoiceEffects.byId(a.voiceEffect);
    if (ve != null) fx.add(ve.ffmpeg);
    if (a.enhance) fx.add(VoiceEffects.enhanceChain);
    fx.add('volume=${n(a.volume)}');
    if (a.fadeIn > 0) fx.add('afade=t=in:st=0:d=${n(a.fadeIn)}');
    if (a.fadeOut > 0) fx.add('afade=t=out:st=${n(math.max(0, a.duration - a.fadeOut))}:d=${n(a.fadeOut)}');
    final ms = (a.start * 1000).round();
    final l = _newLabel('au');
    _graph.add('[$i:a]${fx.join(',')},aformat=sample_fmts=fltp:channel_layouts=stereo,'
        'atrim=duration=${n(a.duration)},adelay=delays=$ms:all=1[$l]');
    return l;
  }
}
