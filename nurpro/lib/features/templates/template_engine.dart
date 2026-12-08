// Builds ready-to-edit projects from trending template recipes.
// Every template is a normal project afterwards: users can keep editing it.
import 'dart:math' as math;

import '../../data/models/project.dart';
import '../../data/repositories/project_repository.dart';
import '../../services/ai/cutout_service.dart';
import '../../services/export/composition_builder.dart';
import '../../services/media/media_importer.dart';
import '../../services/media/thumbnail_cache.dart';

class TemplateEngine {
  TemplateEngine(this.repo);
  final ProjectRepository repo;

  Future<Project?> build(String templateId, List<String> media, {void Function(double)? progress}) async {
    final p = repo.create(name: _names[templateId] ?? 'Template');
    final clips = <MediaClip>[];
    for (var i = 0; i < media.length; i++) {
      progress?.call(i / (media.length + 1));
      final c = await MediaImporter.toClip(p.id, media[i]);
      if (c != null) clips.add(c);
    }
    if (clips.length != media.length) return null;
    switch (templateId) {
      case 'sky':
        await _sky(p, clips[0], clips[1]);
      case 'giant':
        await _giant(p, clips[0], clips[1]);
      case 'cutout_collage':
        await _collage(p, clips);
      case 'trick3d':
        await _trick3d(p, clips[0]);
      case 'outfit':
        _outfit(p, clips);
      default:
        p.clips.addAll(clips);
    }
    progress?.call(1);
    final first = p.clips.isNotEmpty ? p.clips.first : null;
    if (first != null) {
      p.thumbnailPath = await ThumbnailCache.cover(first.path, first.isImage, '${ProjectRepository.dirFor(p.id).path}/cover.jpg');
    }
    await repo.save(p);
    return p;
  }

  static const _names = {
    'sky': 'Sky Replace',
    'giant': 'Giant',
    'cutout_collage': 'Cutout Collage',
    'trick3d': '3D Trick',
    'outfit': 'Outfit Transition',
  };

  /// Scale for an overlay whose base width is [baseFrac]×canvas width so it covers the canvas.
  static double _coverScale(Project p, MediaClip c, double baseFrac) {
    final (dw, dh) = CompositionBuilder.displaySize(c);
    final canvasW = p.ratio.w.toDouble(), canvasH = p.ratio.h.toDouble();
    final sw = 1 / baseFrac; // match width
    final heightAtSw = baseFrac * sw * canvasW * dh / dw; // in canvas units
    return heightAtSw >= canvasH ? sw : sw * canvasH / heightAtSw;
  }

  /// Sky replace: the new sky is the background clip; the video sits on top
  /// with its sky keyed out (chroma key tuned for blue/bright sky).
  Future<void> _sky(Project p, MediaClip video, MediaClip sky) async {
    final d = video.duration;
    sky
      ..sourceDuration = d
      ..trimEnd = d
      ..animIn = AnimSpec('zoom_out_in', duration: math.min(2, d / 2));
    p.clips.add(sky);
    final pipClip = MediaClip.fromJson(video.toJson())
      ..chroma = ChromaKey(color: 0xFF7EC0EE, similarity: .28, smoothness: .12)
      ..filterId = 'sunset'
      ..filterIntensity = .5;
    p.overlays.add(OverlayItem(
      id: newId(),
      kind: OverlayKind.pip,
      start: 0,
      duration: d,
      layer: 1,
      clip: pipClip,
      base: Keyframe(scale: _coverScale(p, video, 0.6)),
    ));
  }

  /// Giant: a cut-out person grows huge over the background, with a shake.
  Future<void> _giant(Project p, MediaClip bg, MediaClip person) async {
    if (bg.isImage) {
      bg
        ..sourceDuration = 5
        ..trimEnd = 5;
    }
    p.clips.add(bg);
    final d = bg.duration;
    final cut = ProjectRepository.newFile(p.id, 'png');
    final ok = await CutoutService.instance.cutout(person.path, cut);
    p.overlays.add(OverlayItem(
      id: newId(),
      kind: OverlayKind.sticker,
      start: 0.3,
      duration: d - 0.3,
      layer: 1,
      imagePath: ok ? cut : person.path,
      keyframes: [
        Keyframe(time: 0, x: .5, y: .78, scale: .4),
        Keyframe(time: math.min(1.5, d / 2), x: .5, y: .55, scale: 2.6),
      ],
    ));
    p.effects.add(EffectClip(id: newId(), effectId: 'shake', start: 0.3, duration: math.min(1.5, d / 2), intensity: .7));
    p.audio.add(AudioClip(
        id: newId(), path: 'assets/sfx/boom.m4a', kind: AudioKind.sfx, start: 0.3, sourceDuration: 2, title: 'Boom'));
  }

  /// Collage: background colour, each cut-out photo drops in one after another.
  Future<void> _collage(Project p, List<MediaClip> photos) async {
    p.background = CanvasBackground(type: BackgroundType.color, color: 0xFFF107A3);
    const total = 6.0;
    // Base canvas: a blank 6 s colour clip made from the first photo, fully masked out.
    final bg = MediaClip.fromJson(photos.first.toJson())
      ..id = newId()
      ..sourceDuration = total
      ..trimEnd = total
      ..mask = MaskData(shape: MaskShape.circle, size: 0.0001);
    p.clips.add(bg);
    final spots = [(.3, .3, -8.0), (.7, .45, 6.0), (.4, .7, -4.0)];
    for (var i = 0; i < photos.length; i++) {
      final cut = ProjectRepository.newFile(p.id, 'png');
      final ok = await CutoutService.instance.cutout(photos[i].path, cut);
      final s = spots[i % spots.length];
      p.overlays.add(OverlayItem(
        id: newId(),
        kind: OverlayKind.sticker,
        start: i * .6,
        duration: total - i * .6,
        layer: i + 1,
        imagePath: ok ? cut : photos[i].path,
        base: Keyframe(x: s.$1, y: s.$2, rotation: s.$3, scale: 1.5),
        animIn: AnimSpec('drop_in', duration: .5),
        animLoop: AnimSpec('float', duration: 2),
      ));
      p.audio.add(AudioClip(
          id: newId(), path: 'assets/sfx/pop.m4a', kind: AudioKind.sfx, start: i * .6, sourceDuration: .3, title: 'Pop'));
    }
    p.audio.add(AudioClip(
        id: newId(), path: 'assets/music/sunny_steps.m4a', kind: AudioKind.music, start: 0, sourceDuration: 32,
        trimEnd: total, title: 'Sunny Steps', fadeOut: 1));
  }

  /// 3D trick: background zooms while the cut-out subject scales the other
  /// way, creating a parallax "pop-out" effect.
  Future<void> _trick3d(Project p, MediaClip photo) async {
    const d = 5.0;
    photo
      ..sourceDuration = d
      ..trimEnd = d
      ..adjust.vignette = 40;
    p.clips.add(photo);
    p.effects.add(EffectClip(id: newId(), effectId: 'blur_soft', start: 0, duration: d, intensity: .1));
    final cut = ProjectRepository.newFile(p.id, 'png');
    if (await CutoutService.instance.cutout(photo.path, cut)) {
      // Match the sticker to the fitted photo size, then push it toward the viewer.
      final (dw, dh) = CompositionBuilder.displaySize(photo);
      final (fw, _) = CompositionBuilder.fit(dw, dh, p.ratio.w * 1000.0, p.ratio.h * 1000.0);
      final s = fw / (p.ratio.w * 1000.0) / 0.35;
      p.overlays.add(OverlayItem(
        id: newId(),
        kind: OverlayKind.sticker,
        start: 0,
        duration: d,
        layer: 1,
        imagePath: cut,
        keyframes: [Keyframe(time: 0, scale: s), Keyframe(time: d, scale: s * 1.18, y: .47)],
      ));
    }
    p.audio.add(AudioClip(
        id: newId(), path: 'assets/music/rising_tower.m4a', kind: AudioKind.music, start: 0, sourceDuration: 32,
        trimEnd: d, title: 'Rising Tower', fadeOut: 1));
  }

  /// Outfit transition: clips cut on the beat with flash/glitch transitions.
  void _outfit(Project p, List<MediaClip> clips) {
    const bpm = 128;
    const beat = 60 / bpm;
    const len = beat * 4;
    final trs = ['white', 'pixelize', 'zoomin', 'slice'];
    for (var i = 0; i < clips.length; i++) {
      final c = clips[i];
      if (c.isImage) {
        c
          ..sourceDuration = len
          ..trimEnd = len;
      } else {
        c.trimEnd = math.min(c.sourceDuration, c.trimStart + len);
      }
      if (i < clips.length - 1) c.transition = TransitionSpec(trs[i % trs.length], duration: .25);
      p.clips.add(c);
    }
    final total = p.mainDuration;
    p.audio.add(AudioClip(
        id: newId(), path: 'assets/music/pocket_party.m4a', kind: AudioKind.music, start: 0, sourceDuration: 32,
        trimEnd: math.min(32, total), title: 'Pocket Party', fadeOut: .5));
    p.beats = [for (var t = 0.0; t < total; t += beat) t];
  }
}
