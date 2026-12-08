// Editor state: the project being edited, selection, playhead, zoom,
// undo/redo, autosave and every editing operation (split, trim, speed,
// processing tools, AI tools…). Widgets only read state and call methods.
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../data/catalogs/content_catalog.dart';
import '../../data/models/project.dart';
import '../../data/repositories/project_repository.dart';
import '../../services/ai/beat_detector.dart';
import '../../services/ai/caption_service.dart';
import '../../services/ai/cutout_service.dart';
import '../../services/ai/motion_tracker.dart';
import '../../services/export/composition_builder.dart';
import '../../services/media/ffmpeg_service.dart';
import '../../services/media/media_importer.dart';
import '../../services/media/thumbnail_cache.dart';
import '../../services/export/export_service.dart';

enum SelKind { none, clip, overlay, audio, effect }

class Selection {
  const Selection(this.kind, [this.id]);
  final SelKind kind;
  final String? id;
  static const none = Selection(SelKind.none);
  bool get isNone => kind == SelKind.none;
}

class EditorController extends ChangeNotifier {
  EditorController(this.project, this.repo) {
    _autosave = Timer.periodic(const Duration(seconds: 4), (_) => saveIfDirty());
  }

  final Project project;
  final ProjectRepository repo;
  late final Timer _autosave;
  final _ff = FfmpegService.instance;

  // ----------------------------------------------------------------- state
  Selection selection = Selection.none;
  double time = 0; // playhead (timeline seconds)
  double pps = 60; // timeline zoom: pixels per second
  bool playing = false;
  bool dirty = false;
  DateTime? lastSaved;

  /// Long-running operation shown as an overlay (null = idle).
  String? busy;
  double? busyProgress;

  /// Region-selection mode on the preview (tracking / object removal / crop).
  String? regionMode; // 'track' | 'remove'

  final _undo = <String>[];
  final _redo = <String>[];
  String? _pending;

  bool get canUndo => _undo.isNotEmpty;
  bool get canRedo => _redo.isNotEmpty;
  double get duration => project.duration;

  // --------------------------------------------------------------- history

  String _snap() => jsonEncode(project.toJson());

  void _restore(String s) {
    final p = Project.fromJson(jsonDecode(s) as Map<String, dynamic>);
    project
      ..ratio = p.ratio
      ..background = p.background
      ..clips = p.clips
      ..overlays = p.overlays
      ..audio = p.audio
      ..effects = p.effects
      ..beats = p.beats
      ..markers = p.markers
      ..mainVolume = p.mainVolume
      ..name = p.name;
    if (!_selectionExists()) selection = Selection.none;
    time = time.clamp(0, math.max(0, duration));
    dirty = true;
    notifyListeners();
  }

  bool _selectionExists() => switch (selection.kind) {
        SelKind.none => true,
        SelKind.clip => project.clips.any((c) => c.id == selection.id),
        SelKind.overlay => project.overlays.any((c) => c.id == selection.id),
        SelKind.audio => project.audio.any((c) => c.id == selection.id),
        SelKind.effect => project.effects.any((c) => c.id == selection.id),
      };

  /// Start a continuous edit (e.g. slider drag). Call [endEdit] when done.
  void beginEdit() => _pending ??= _snap();

  /// Apply a mutation and repaint without creating an undo step.
  void live(void Function() fn) {
    beginEdit();
    fn();
    dirty = true;
    notifyListeners();
  }

  void endEdit() {
    final before = _pending;
    _pending = null;
    if (before == null) return;
    if (before != _snap()) {
      _undo.add(before);
      if (_undo.length > 60) _undo.removeAt(0);
      _redo.clear();
    }
    notifyListeners();
  }

  /// One-shot undoable edit.
  void edit(void Function() fn) {
    beginEdit();
    fn();
    dirty = true;
    endEdit();
  }

  void undo() {
    if (_undo.isEmpty) return;
    _redo.add(_snap());
    _restore(_undo.removeLast());
  }

  void redo() {
    if (_redo.isEmpty) return;
    _undo.add(_snap());
    _restore(_redo.removeLast());
  }

  Future<void> saveIfDirty() async {
    if (!dirty) return;
    dirty = false;
    await repo.save(project);
    lastSaved = DateTime.now();
    notifyListeners();
  }

  Future<void> _updateCover() async {
    if (project.clips.isEmpty) return;
    final c = project.clips.first;
    final out = '${ProjectRepository.dirFor(project.id).path}/cover.jpg';
    final p = await ThumbnailCache.cover(c.path, c.isImage, out);
    if (p != null) {
      project.thumbnailPath = p;
      dirty = true;
    }
  }

  @override
  void dispose() {
    _autosave.cancel();
    if (dirty) repo.save(project);
    super.dispose();
  }

  // -------------------------------------------------------------- helpers

  /// Repaint listeners after an external state change (playback, region mode).
  void refresh() => notifyListeners();

  void select(Selection s) {
    selection = s;
    regionMode = null;
    notifyListeners();
  }

  void seek(double t) {
    time = t.clamp(0, math.max(0.0, duration));
    notifyListeners();
  }

  void setZoom(double v) {
    pps = v.clamp(8, 400);
    notifyListeners();
  }

  MediaClip? get selectedClip =>
      selection.kind == SelKind.clip ? project.clips.where((c) => c.id == selection.id).firstOrNull : null;
  OverlayItem? get selectedOverlay =>
      selection.kind == SelKind.overlay ? project.overlays.where((c) => c.id == selection.id).firstOrNull : null;
  AudioClip? get selectedAudio =>
      selection.kind == SelKind.audio ? project.audio.where((c) => c.id == selection.id).firstOrNull : null;
  EffectClip? get selectedEffect =>
      selection.kind == SelKind.effect ? project.effects.where((c) => c.id == selection.id).firstOrNull : null;

  /// Media clip targeted by clip tools: selected main clip or the selected PIP's media.
  MediaClip? get targetClip => selectedClip ?? selectedOverlay?.clip;

  int indexOfClip(String id) => project.clips.indexWhere((c) => c.id == id);

  double clipStart(MediaClip c) {
    final i = indexOfClip(c.id);
    return i < 0 ? 0 : project.clipStarts()[i];
  }

  Future<T?> _busy<T>(String msg, Future<T> Function() job) async {
    busy = msg;
    busyProgress = null;
    notifyListeners();
    try {
      return await job();
    } catch (e) {
      debugPrint('Operation failed: $e');
      return null;
    } finally {
      busy = null;
      busyProgress = null;
      notifyListeners();
    }
  }

  void _progress(double p) {
    busyProgress = p.clamp(0, 1);
    notifyListeners();
  }

  String _newPath(String ext) => ProjectRepository.newFile(project.id, ext);

  // ================================================================ clips

  Future<void> addMedia(List<String> paths, {bool asPip = false}) async {
    if (paths.isEmpty) return;
    await _busy(tr('home.importing'), () async {
      final clips = <MediaClip>[];
      for (final p in paths) {
        final c = await MediaImporter.toClip(project.id, p);
        if (c != null) clips.add(c);
      }
      if (clips.isEmpty) return;
      edit(() {
        if (asPip) {
          var layer = project.overlays.fold<int>(0, (m, o) => math.max(m, o.layer)) + 1;
          for (final c in clips) {
            final o = OverlayItem(
              id: newId(),
              kind: OverlayKind.pip,
              start: time,
              duration: c.duration,
              layer: layer++,
              clip: c,
              base: Keyframe(x: .5, y: .5, scale: 1),
            );
            project.overlays.add(o);
            selection = Selection(SelKind.overlay, o.id);
          }
        } else {
          final sel = selectedClip;
          final at = sel == null ? project.clips.length : indexOfClip(sel.id) + 1;
          project.clips.insertAll(at, clips);
        }
      });
      await _updateCover();
    });
  }

  /// Split whatever is selected (or the main clip under the playhead) at the playhead.
  /// Splits the selected item (or, with nothing selected, the main clip) at the
  /// playhead. Returns false when the playhead is not inside it.
  bool split() {
    final o = selectedOverlay;
    if (o != null) {
      final cut = time - o.start;
      if (cut <= 0.1 || cut >= o.duration - 0.1) return false;
      edit(() {
        final b = OverlayItem.fromJson(o.toJson())
          ..id = newId()
          ..start = time
          ..duration = o.duration - cut
          ..animIn = null;
        b.keyframes = o.keyframes.map((k) => k.copy(time: k.time - cut)).where((k) => k.time >= 0).toList();
        if (b.clip != null) {
          b.clip!
            ..id = newId()
            ..trimStart = o.clip!.trimStart + o.clip!.sourceOffsetAt(cut);
        }
        if (o.clip != null) o.clip!.trimEnd = o.clip!.trimStart + o.clip!.sourceOffsetAt(cut);
        o
          ..duration = cut
          ..animOut = null
          ..keyframes = o.keyframes.where((k) => k.time <= cut).toList();
        project.overlays.add(b);
        selection = Selection(SelKind.overlay, b.id);
      });
      return true;
    }
    final a = selectedAudio;
    if (a != null) {
      final cut = time - a.start;
      if (cut <= 0.1 || cut >= a.duration - 0.1) return false;
      edit(() {
        final b = AudioClip.fromJson(a.toJson())
          ..id = newId()
          ..start = time
          ..trimStart = a.trimStart + cut
          ..fadeIn = 0;
        a
          ..trimEnd = a.trimStart + cut
          ..fadeOut = 0;
        project.audio.add(b);
        selection = Selection(SelKind.audio, b.id);
      });
      return true;
    }
    final e = selectedEffect;
    if (e != null) {
      final cut = time - e.start;
      if (cut <= 0.1 || cut >= e.duration - 0.1) return false;
      edit(() {
        final b = EffectClip.fromJson(e.toJson())
          ..id = newId()
          ..start = time
          ..duration = e.duration - cut;
        e.duration = cut;
        project.effects.add(b);
      });
      return true;
    }
    // Main clip
    final i = selectedClip != null ? indexOfClip(selectedClip!.id) : project.clipIndexAt(time);
    if (i < 0) return false;
    final c = project.clips[i];
    final local = time - project.clipStarts()[i];
    if (local <= 0.1 || local >= c.duration - 0.1) return false;
    edit(() {
      final src = c.trimStart + c.sourceOffsetAt(local);
      final b = MediaClip.fromJson(c.toJson())
        ..id = newId()
        ..trimStart = src
        ..animIn = null
        ..curve = [];
      c
        ..trimEnd = src
        ..transition = null
        ..animOut = null
        ..curve = [];
      project.clips.insert(i + 1, b);
      selection = Selection(SelKind.clip, b.id);
    });
    return true;
  }

  void deleteSelected() {
    final s = selection;
    edit(() {
      switch (s.kind) {
        case SelKind.clip:
          project.clips.removeWhere((c) => c.id == s.id);
        case SelKind.overlay:
          project.overlays.removeWhere((c) => c.id == s.id);
        case SelKind.audio:
          project.audio.removeWhere((c) => c.id == s.id);
        case SelKind.effect:
          project.effects.removeWhere((c) => c.id == s.id);
        case SelKind.none:
          break;
      }
      selection = Selection.none;
      time = time.clamp(0, math.max(0, project.duration));
    });
  }

  void duplicateSelected() {
    edit(() {
      final c = selectedClip;
      if (c != null) {
        final d = MediaClip.fromJson(c.toJson())..id = newId();
        project.clips.insert(indexOfClip(c.id) + 1, d);
        selection = Selection(SelKind.clip, d.id);
        return;
      }
      final o = selectedOverlay;
      if (o != null) {
        final d = OverlayItem.fromJson(o.toJson())
          ..id = newId()
          ..start = o.end
          ..layer = o.layer + 1;
        if (d.clip != null) d.clip!.id = newId();
        project.overlays.add(d);
        selection = Selection(SelKind.overlay, d.id);
        return;
      }
      final a = selectedAudio;
      if (a != null) {
        final d = AudioClip.fromJson(a.toJson())
          ..id = newId()
          ..start = a.end;
        project.audio.add(d);
        selection = Selection(SelKind.audio, d.id);
        return;
      }
      final e = selectedEffect;
      if (e != null) {
        final d = EffectClip.fromJson(e.toJson())
          ..id = newId()
          ..start = e.end;
        project.effects.add(d);
        selection = Selection(SelKind.effect, d.id);
      }
    });
  }

  void reorder(int from, int to) {
    edit(() {
      if (to > from) to--;
      final c = project.clips.removeAt(from);
      project.clips.insert(to, c);
    });
    _updateCover();
  }

  /// Trim a main clip from either edge by [deltaTimeline] seconds (live; call endEdit after).
  void trimClip(MediaClip c, {required bool left, required double deltaTimeline}) {
    live(() {
      final ds = deltaTimeline * c.effectiveSpeed;
      if (c.isImage) {
        final nd = (c.trimmedSource + (left ? -ds : ds)).clamp(0.3, 600.0);
        c
          ..trimStart = 0
          ..trimEnd = nd
          ..sourceDuration = math.max(c.sourceDuration, nd);
        return;
      }
      if (left) {
        c.trimStart = (c.trimStart + ds).clamp(0.0, c.trimEnd - 0.2);
      } else {
        c.trimEnd = (c.trimEnd + ds).clamp(c.trimStart + 0.2, c.sourceDuration);
      }
    });
  }

  /// Move/resize overlay, audio or effect items (live).
  /// Move: (ds, 0). Left handle: (ds, -ds). Right handle: (0, dd).
  void moveItem({required double deltaStart, double deltaDuration = 0}) {
    final isLeft = deltaStart != 0 && deltaDuration != 0;
    final isRight = deltaStart == 0 && deltaDuration != 0;
    live(() {
      final o = selectedOverlay;
      if (o != null) {
        final c = o.clip;
        if (c != null && !c.isImage && (isLeft || isRight)) {
          // PIP video: trimming changes the source range, not playback speed.
          if (isLeft) {
            final nt = (c.trimStart + deltaStart * c.effectiveSpeed).clamp(0.0, c.trimEnd - 0.2);
            o.start = math.max(0.0, o.start + (nt - c.trimStart) / c.effectiveSpeed);
            c.trimStart = nt;
          } else {
            c.trimEnd = (c.trimEnd + deltaDuration * c.effectiveSpeed).clamp(c.trimStart + 0.2, c.sourceDuration);
          }
          o.duration = c.duration;
          return;
        }
        if (isLeft) {
          final ds = deltaStart.clamp(-o.start, o.duration - 0.2);
          o
            ..start += ds
            ..duration -= ds;
        } else if (isRight) {
          o.duration = math.max(0.2, o.duration + deltaDuration);
        } else {
          o.start = math.max(0.0, o.start + deltaStart);
        }
        return;
      }
      final a = selectedAudio;
      if (a != null) {
        if (isLeft) {
          final nt = (a.trimStart + deltaStart).clamp(0.0, a.trimEnd - 0.2);
          a.start = math.max(0.0, a.start + nt - a.trimStart);
          a.trimStart = nt;
        } else if (isRight) {
          a.trimEnd = (a.trimEnd + deltaDuration).clamp(a.trimStart + 0.2, a.sourceDuration);
        } else {
          a.start = math.max(0.0, a.start + deltaStart);
        }
        return;
      }
      final e = selectedEffect;
      if (e != null) {
        if (isLeft) {
          final ds = deltaStart.clamp(-e.start, e.duration - 0.2);
          e
            ..start += ds
            ..duration -= ds;
        } else if (isRight) {
          e.duration = math.max(0.2, e.duration + deltaDuration);
        } else {
          e.start = math.max(0.0, e.start + deltaStart);
        }
      }
    });
  }

  // ------------------------------------------------------ processing tools

  Future<void> _replaceSource(MediaClip c, String newPath, {bool keepTrim = false}) async {
    final info = await _ff.probe(newPath);
    edit(() {
      c.originalPath ??= c.path;
      c.path = newPath;
      if (!keepTrim) {
        c
          ..sourceDuration = info.duration > 0 ? info.duration : c.trimmedSource
          ..trimStart = 0
          ..trimEnd = info.duration > 0 ? info.duration : c.trimmedSource;
      }
      c
        ..width = info.width
        ..height = info.height
        ..hasAudio = info.hasAudio;
    });
  }

  Future<bool> reverse() async {
    final c = targetClip;
    if (c == null || c.isImage) return false;
    final out = _newPath('mp4');
    final ok = await _busy(tr('processing'), () => _ff.reverse(c, out)) ?? false;
    if (ok) {
      await _replaceSource(c, out);
      edit(() => c.reversed = !c.reversed);
    }
    return ok;
  }

  Future<bool> stabilize() async {
    final c = targetClip;
    if (c == null || c.isImage) return false;
    final out = _newPath('mp4');
    final ok = await _busy(tr('ed.stabilize'), () => _ff.stabilize(c, out, '$out.trf', progress: _progress)) ?? false;
    if (ok) {
      await _replaceSource(c, out);
      edit(() => c.stabilized = true);
    }
    return ok;
  }

  Future<bool> smoothSlowmo() async {
    final c = targetClip;
    if (c == null || c.isImage) return false;
    final out = _newPath('mp4');
    final ok = await _busy(tr('ed.slowmo'), () => _ff.interpolate(c, out, progress: _progress)) ?? false;
    if (ok) {
      await _replaceSource(c, out);
      edit(() {
        c.smoothSlowmo = true;
        if (c.speed > 0.5) c.speed = 0.5;
      });
    }
    return ok;
  }

  Future<bool> enhance() async {
    final c = targetClip;
    if (c == null || c.isImage) return false;
    final out = _newPath('mp4');
    final ok = await _busy(tr('ed.enhance'), () => _ff.enhance(c, out, progress: _progress)) ?? false;
    if (ok) {
      await _replaceSource(c, out);
      edit(() => c.enhanced = true);
    }
    return ok;
  }

  Future<bool> removeObject(NRect region) async {
    final c = targetClip;
    if (c == null || c.isImage) return false;
    final out = _newPath('mp4');
    final ok = await _busy(tr('ed.removeObject'), () => _ff.removeRegion(c, region, out, progress: _progress)) ?? false;
    if (ok) {
      await _replaceSource(c, out);
      edit(() => c.removeRegion = region);
    }
    return ok;
  }

  /// Freeze frame: splits at the playhead and inserts a 3 s still.
  Future<bool> freeze() async {
    final i = selectedClip != null ? indexOfClip(selectedClip!.id) : project.clipIndexAt(time);
    if (i < 0) return false;
    final c = project.clips[i];
    if (c.isImage) return false;
    final local = (time - project.clipStarts()[i]).clamp(0.0, c.duration);
    final src = c.trimStart + c.sourceOffsetAt(local);
    final out = _newPath('jpg');
    final ok = await _busy(tr('ed.freeze'), () async {
      final r = await _ff.run(['-ss', src.toStringAsFixed(3), '-i', c.path, '-frames:v', '1', '-q:v', '2', out]);
      return r.ok;
    });
    if (ok != true) return false;
    selection = Selection(SelKind.clip, c.id);
    time = project.clipStarts()[i] + local;
    if (local > 0.1 && local < c.duration - 0.1) split();
    edit(() {
      final at = indexOfClip(c.id) + 1;
      final still = MediaClip(
        id: newId(),
        path: out,
        kind: MediaKind.image,
        sourceDuration: 3,
        width: c.width,
        height: c.height,
        filterId: c.filterId,
        adjust: ColorAdjust.fromJson(c.adjust.toJson()),
      );
      project.clips.insert(at, still);
      selection = Selection(SelKind.clip, still.id);
    });
    return true;
  }

  Future<bool> extractAudio() async {
    final c = selectedClip;
    if (c == null || !c.hasAudio) return false;
    final out = _newPath('m4a');
    final ok = await _busy(tr('ed.extractAudio'), () => _ff.extractAudio(c, out)) ?? false;
    if (!ok) return false;
    final start = clipStart(c);
    edit(() {
      project.audio.add(AudioClip(
        id: newId(),
        path: out,
        kind: AudioKind.extracted,
        start: start,
        sourceDuration: c.trimmedSource,
        title: 'Audio',
      ));
      c.volume = 0;
    });
    return true;
  }

  /// AI cutout on photo clips, image stickers and PIP photos.
  Future<bool> cutout() async {
    final o = selectedOverlay;
    final c = targetClip;
    String? src;
    if (c != null && c.isImage) src = c.path;
    if (o != null && o.kind == OverlayKind.sticker && o.imagePath != null && !o.isGif) src = o.imagePath;
    if (src == null) return false;
    final out = _newPath('png');
    final ok = await _busy(tr('ed.cutout'), () => CutoutService.instance.cutout(src!, out)) ?? false;
    if (!ok) return false;
    edit(() {
      if (c != null && c.isImage) {
        c.originalPath ??= c.path;
        c.path = out;
      } else if (o != null) {
        o.imagePath = out;
      }
    });
    return true;
  }

  // ============================================================ overlays

  int get _topLayer => project.overlays.fold<int>(0, (m, o) => math.max(m, o.layer)) + 1;

  OverlayItem addText(TextData data, {double? start, double duration = 3, double y = .5}) {
    final o = OverlayItem(
      id: newId(),
      kind: OverlayKind.text,
      start: start ?? time,
      duration: duration,
      layer: _topLayer,
      text: data,
      base: Keyframe(y: y),
    );
    edit(() {
      project.overlays.add(o);
      selection = Selection(SelKind.overlay, o.id);
    });
    return o;
  }

  void addEmoji(String emoji, {String? loopAnim}) {
    final o = OverlayItem(
      id: newId(),
      kind: OverlayKind.sticker,
      start: time,
      duration: 3,
      layer: _topLayer,
      emoji: emoji,
      animLoop: loopAnim == null ? null : AnimSpec(loopAnim, duration: 1),
    );
    edit(() {
      project.overlays.add(o);
      selection = Selection(SelKind.overlay, o.id);
    });
  }

  Future<void> addImageSticker(String path) async {
    final local = ProjectRepository.newFile(project.id, path.toLowerCase().endsWith('.gif') ? 'gif' : 'png');
    await File(path).copy(local);
    final o = OverlayItem(
      id: newId(),
      kind: OverlayKind.sticker,
      start: time,
      duration: 3,
      layer: _topLayer,
      imagePath: local,
      isGif: local.endsWith('.gif'),
    );
    edit(() {
      project.overlays.add(o);
      selection = Selection(SelKind.overlay, o.id);
    });
  }

  void addDoodle(String pngPath) {
    final o = OverlayItem(
      id: newId(),
      kind: OverlayKind.doodle,
      start: time,
      duration: math.max(2.0, math.min(5.0, duration - time)),
      layer: _topLayer,
      imagePath: pngPath,
    );
    edit(() {
      project.overlays.add(o);
      selection = Selection(SelKind.overlay, o.id);
    });
  }

  void addIntroOutro(IntroOutro io) {
    final preset = TextPresets.byId(io.presetId) ?? TextPresets.styles.first;
    final start = io.isIntro ? 0.0 : math.max(0.0, duration - 3);
    edit(() {
      for (var i = 0; i < io.lines.length; i++) {
        final o = OverlayItem(
          id: newId(),
          kind: OverlayKind.text,
          start: start,
          duration: 3,
          layer: _topLayer,
          text: preset.build(io.lines[i])..fontSize = i == 0 ? 72 : 40,
          base: Keyframe(y: .45 + i * .1),
          animIn: AnimSpec(io.animIn, duration: .6),
          animOut: AnimSpec(io.animOut, duration: .5),
        );
        project.overlays.add(o);
      }
    });
  }

  /// Transform of an overlay at the playhead.
  Keyframe overlayTransformNow(OverlayItem o) => o.transformAt((time - o.start).clamp(0, o.duration));

  /// Applies a transform change from preview gestures. If the overlay has
  /// keyframes, the keyframe at the playhead is created/updated.
  void setOverlayTransform(OverlayItem o, Keyframe k) {
    live(() {
      if (o.keyframes.isEmpty) {
        o.base = k.copy(time: 0);
      } else {
        final lt = (time - o.start).clamp(0.0, o.duration);
        final existing = o.keyframes.where((e) => (e.time - lt).abs() < 0.05).firstOrNull;
        if (existing != null) {
          existing
            ..x = k.x
            ..y = k.y
            ..scale = k.scale
            ..rotation = k.rotation
            ..opacity = k.opacity;
        } else {
          o.keyframes.add(k.copy(time: lt));
          o.keyframes.sort((a, b) => a.time.compareTo(b.time));
        }
      }
    });
  }

  void toggleKeyframe(OverlayItem o) {
    edit(() {
      final lt = (time - o.start).clamp(0.0, o.duration);
      final existing = o.keyframes.where((e) => (e.time - lt).abs() < 0.05).firstOrNull;
      if (existing != null) {
        o.keyframes.remove(existing);
        if (o.keyframes.isEmpty) o.base = existing.copy(time: 0);
      } else {
        final cur = o.transformAt(lt);
        if (o.keyframes.isEmpty && lt > 0.05) o.keyframes.add(o.base.copy(time: 0));
        o.keyframes.add(cur.copy(time: lt));
        o.keyframes.sort((a, b) => a.time.compareTo(b.time));
      }
    });
  }

  bool hasKeyframeNow(OverlayItem o) {
    final lt = time - o.start;
    return o.keyframes.any((e) => (e.time - lt).abs() < 0.05);
  }

  // ============================================================== audio

  Future<void> addAudio(String path, AudioKind kind, {String? title, double? sourceDuration}) async {
    final a = await _busy(tr('home.importing'), () => MediaImporter.toAudio(project.id, path, kind, time, title: title));
    if (a == null) return;
    if (sourceDuration != null) {
      a
        ..sourceDuration = sourceDuration
        ..trimEnd = sourceDuration;
    }
    if (kind == AudioKind.music) {
      a.trimEnd = math.min(a.sourceDuration, math.max(1.0, duration - time > 1 ? duration - time : a.sourceDuration));
    }
    edit(() {
      project.audio.add(a);
      selection = Selection(SelKind.audio, a.id);
    });
  }

  // =========================================================== AI tools

  /// Auto Beat: analyse the first music track (or main audio) and mark beats.
  Future<int> autoBeat() async {
    final music = project.audio.where((a) => a.kind == AudioKind.music).firstOrNull ?? project.audio.firstOrNull;
    final r = await _busy(tr('ed.beats'), () async {
      final tmp = await getTemporaryDirectory();
      final pcm = '${tmp.path}/beats.pcm';
      const rate = 11025;
      if (music != null) {
        final src = music.path.startsWith('assets/') ? await ExportService.materializeAsset(music.path) : music.path;
        if (!await _ff.decodePcm(src, pcm, rate: rate, start: music.trimStart, dur: music.duration)) return <double>[];
        final b = await BeatDetector.fromFile(pcm, rate);
        return b.map((t) => music.start + t).toList();
      }
      // Main track audio
      final out = <double>[];
      final starts = project.clipStarts();
      for (var i = 0; i < project.clips.length; i++) {
        final c = project.clips[i];
        if (!c.hasAudio || c.isImage) continue;
        if (!await _ff.decodePcm(c.path, pcm, rate: rate, start: c.trimStart, dur: c.trimmedSource)) continue;
        final b = await BeatDetector.fromFile(pcm, rate);
        out.addAll(b.map((t) => starts[i] + c.localAtSourceOffset(t)));
      }
      return out;
    });
    final beats = r ?? [];
    edit(() => project.beats = beats);
    return beats.length;
  }

  /// AI cut: removes silent parts of every main video clip.
  Future<int> removeSilence() async {
    var removed = 0;
    await _busy(tr('ed.removeSilence'), () async {
      final newClips = <MediaClip>[];
      for (var ci = 0; ci < project.clips.length; ci++) {
        _progress(ci / project.clips.length);
        final c = project.clips[ci];
        if (!c.hasAudio || c.isImage) {
          newClips.add(c);
          continue;
        }
        final tmp = await getTemporaryDirectory();
        final a = '${tmp.path}/sil.m4a';
        await _ff.run(['-ss', '${c.trimStart}', '-t', '${c.trimmedSource}', '-i', c.path, '-vn', '-c:a', 'aac', a],
            collectLogs: false);
        final sil = await _ff.detectSilence(a, noiseDb: -35, minDur: 0.6);
        if (sil.isEmpty) {
          newClips.add(c);
          continue;
        }
        var cursor = 0.0;
        final total = c.trimmedSource;
        for (final s in sil) {
          final keepEnd = s.$1 + 0.1;
          if (keepEnd - cursor > 0.3) {
            newClips.add(MediaClip.fromJson(c.toJson())
              ..id = newId()
              ..trimStart = c.trimStart + cursor
              ..trimEnd = c.trimStart + math.min(total, keepEnd)
              ..transition = null);
          }
          removed++;
          cursor = s.$2.isFinite ? math.max(cursor, s.$2 - 0.1) : total;
        }
        if (total - cursor > 0.3) {
          newClips.add(MediaClip.fromJson(c.toJson())
            ..id = newId()
            ..trimStart = c.trimStart + cursor
            ..trimEnd = c.trimEnd);
        }
      }
      edit(() {
        project.clips = newClips;
        selection = Selection.none;
      });
    });
    return removed;
  }

  /// AI cut: marks scene changes ("best moments") on the timeline.
  Future<int> bestMoments() async {
    final marks = await _busy(tr('ed.bestMoments'), () async {
      final out = <double>[];
      final starts = project.clipStarts();
      for (var i = 0; i < project.clips.length; i++) {
        final c = project.clips[i];
        if (c.isImage) continue;
        _progress(i / project.clips.length);
        final tmp = await getTemporaryDirectory();
        final seg = '${tmp.path}/scene.mp4';
        await _ff.run(['-ss', '${c.trimStart}', '-t', '${c.trimmedSource}', '-i', c.path, '-an', '-c:v', 'copy', seg],
            collectLogs: false);
        final sc = await _ff.detectScenes(seg, threshold: 0.3);
        out.addAll(sc.map((t) => starts[i] + c.localAtSourceOffset(t)));
      }
      return out;
    });
    edit(() => project.markers = marks ?? []);
    return marks?.length ?? 0;
  }

  /// Auto captions for every main clip (and extracted/voice audio clips).
  Future<int> autoCaptions(String locale, String presetId) async {
    final preset = TextPresets.byId(presetId) ?? TextPresets.captionStyles.first;
    final service = CaptionService();
    final segs = <CaptionSegment>[];
    await _busy(tr('ed.captions'), () async {
      final starts = project.clipStarts();
      for (var i = 0; i < project.clips.length; i++) {
        final c = project.clips[i];
        if (!c.hasAudio || c.isImage || c.volume == 0) continue;
        _progress(i / math.max(1, project.clips.length));
        await for (final s in service.transcribe(
          mediaPath: c.path,
          from: c.trimStart,
          dur: c.trimmedSource,
          locale: locale,
          timelineOffset: starts[i],
          speed: c.effectiveSpeed,
        )) {
          segs.add(s);
        }
      }
      for (final a in project.audio.where((a) => a.kind == AudioKind.voiceover || a.kind == AudioKind.extracted)) {
        if (a.path.startsWith('assets/')) continue;
        await for (final s in service.transcribe(
            mediaPath: a.path, from: a.trimStart, dur: a.duration, locale: locale, timelineOffset: a.start)) {
          segs.add(s);
        }
      }
    });
    if (segs.isEmpty) return 0;
    edit(() {
      project.overlays.removeWhere((o) => o.text?.isCaption ?? false);
      var layer = _topLayer;
      for (final s in segs) {
        project.overlays.add(OverlayItem(
          id: newId(),
          kind: OverlayKind.text,
          start: s.start,
          duration: math.max(0.5, s.end - s.start),
          layer: layer,
          text: preset.build(s.text),
          base: Keyframe(y: .78),
        ));
      }
    });
    return segs.length;
  }

  /// Restyles all captions with a preset.
  void restyleCaptions(String presetId) {
    final preset = TextPresets.byId(presetId);
    if (preset == null) return;
    edit(() {
      for (final o in project.overlays.where((o) => o.text?.isCaption ?? false)) {
        o.text = preset.build(o.text!.text);
      }
    });
  }

  /// Motion tracking: [box] is normalized to the canvas.
  Future<bool> track(OverlayItem o, NBox box) async {
    final i = project.clipIndexAt(o.start);
    if (i < 0) return false;
    final c = project.clips[i];
    if (c.isImage) return false;
    final starts = project.clipStarts();
    final clipStartT = starts[i];
    final endT = math.min(o.end, clipStartT + c.duration);
    if (endT - o.start < 0.3) return false;

    // Canvas ↔ clip frame mapping (fit inside canvas, centered).
    final (dw, dh) = CompositionBuilder.displaySize(c);
    final (fw, fh) = CompositionBuilder.fit(dw, dh, project.ratio.w * 1000.0, project.ratio.h * 1000.0);
    final fx = fw / (project.ratio.w * 1000.0), fy = fh / (project.ratio.h * 1000.0);
    double toClipX(double x) => ((x - (1 - fx) / 2) / fx).clamp(0.0, 1.0);
    double toClipY(double y) => ((y - (1 - fy) / 2) / fy).clamp(0.0, 1.0);
    double toCanvasX(double x) => (1 - fx) / 2 + x * fx;
    double toCanvasY(double y) => (1 - fy) / 2 + y * fy;

    if (c.rotation != 0 || c.crop != null || c.flipH || c.flipV) {
      // Tracking runs on the raw source; geometry edits would need re-mapping.
      return false;
    }
    final srcFrom = c.trimStart + c.sourceOffsetAt(o.start - clipStartT);
    final srcTo = c.trimStart + c.sourceOffsetAt(endT - clipStartT);
    const fps = 10;
    final pts = await _busy(tr('ed.track'), () async {
      final tmp = await getTemporaryDirectory();
      final raw = '${tmp.path}/track.raw';
      const w = 160;
      final h = ((w * c.height / c.width) / 2).round() * 2;
      if (!await _ff.grayFrames(c.path, raw, start: srcFrom, dur: srcTo - srcFrom, fps: fps, width: w)) return null;
      final b = (toClipX(box.left), toClipY(box.top), box.width / fx, box.height / fy);
      return MotionTracker.trackFile(raw, w, h, fps, b);
    });
    if (pts == null || pts.length < 2) return false;
    edit(() {
      final base = o.transformAt(0);
      final first = pts.first;
      final offX = base.x - toCanvasX(first.cx), offY = base.y - toCanvasY(first.cy);
      final kfs = <Keyframe>[];
      for (var k = 0; k < pts.length; k += 2) {
        final p = pts[k];
        final local = c.localAtSourceOffset(srcFrom - c.trimStart + p.time) - (o.start - clipStartT);
        kfs.add(base.copy(time: local)
          ..x = toCanvasX(p.cx) + offX
          ..y = toCanvasY(p.cy) + offY);
      }
      o.keyframes = kfs;
    });
    return true;
  }
}

/// Rectangle in normalized (0..1) canvas coordinates.
class NBox {
  const NBox(this.left, this.top, this.width, this.height);
  final double left, top, width, height;
}
