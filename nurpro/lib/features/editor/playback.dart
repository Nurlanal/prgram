// Real-time preview engine. A master clock (driven by a Ticker in the editor
// screen) advances the playhead; video_player controllers (one per visible
// clip, pooled) and audioplayers instances follow it, re-syncing when they
// drift. Effects, overlays, filters and masks are drawn by Flutter on top, so
// nothing has to be re-encoded to preview an edit.
import 'dart:io';
import 'dart:math' as math;

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:video_player/video_player.dart';

import '../../data/models/project.dart';
import 'editor_controller.dart';

class PlaybackEngine extends ChangeNotifier {
  PlaybackEngine(this.editor);
  final EditorController editor;

  final _videos = <String, _PooledVideo>{}; // key: clip id
  final _audio = <String, AudioPlayer>{}; // key: audio clip id
  final _audioPaths = <String, String>{};
  static const _maxVideos = 5;

  DateTime? _lastTick;
  bool _disposed = false;

  Project get p => editor.project;

  // --------------------------------------------------------------- videos

  /// Initialized controller for [c] (null while loading).
  VideoPlayerController? videoFor(MediaClip c) {
    if (c.isImage) return null;
    final pv = _videos[c.id];
    if (pv != null && pv.path == c.path) {
      pv.lastUsed = DateTime.now();
      return pv.ready ? pv.ctrl : null;
    }
    pv?.dispose();
    final ctrl = VideoPlayerController.file(File(c.path), videoPlayerOptions: VideoPlayerOptions(mixWithOthers: true));
    final entry = _PooledVideo(c.path, ctrl);
    _videos[c.id] = entry;
    ctrl.initialize().then((_) {
      if (_disposed) return;
      entry.ready = true;
      ctrl.setVolume(0); // sync() sets the clip's volume
      _seekVideo(c, entry, force: true);
      notifyListeners();
    }).catchError((Object e) {
      debugPrint('video init failed: $e');
    });
    _evict();
    return null;
  }

  void _evict() {
    if (_videos.length <= _maxVideos) return;
    final entries = _videos.entries.toList()..sort((a, b) => a.value.lastUsed.compareTo(b.value.lastUsed));
    for (final e in entries.take(_videos.length - _maxVideos)) {
      e.value.dispose();
      _videos.remove(e.key);
    }
  }

  /// Timeline position → (clip, source seconds) for main clips.
  void _seekVideo(MediaClip c, _PooledVideo v, {bool force = false}) {
    final i = editor.indexOfClip(c.id);
    double local;
    if (i >= 0) {
      local = editor.time - p.clipStarts()[i];
    } else {
      final o = p.overlays.where((o) => o.clip?.id == c.id).firstOrNull;
      if (o == null) return;
      local = editor.time - o.start;
    }
    local = local.clamp(0.0, c.duration);
    final src = c.trimStart + c.sourceOffsetAt(local);
    final pos = v.ctrl.value.position.inMilliseconds / 1000;
    final drift = (pos - src).abs();
    if (force || (!editor.playing && drift > 0.04) || (editor.playing && drift > 0.3)) {
      v.ctrl.seekTo(Duration(milliseconds: (src * 1000).round()));
    }
  }

  /// Clips that should be visible at the playhead (main ± transition neighbour, PIPs).
  Set<String> _activeVideoIds() {
    final t = editor.time;
    final ids = <String>{};
    final starts = p.clipStarts();
    for (var i = 0; i < p.clips.length; i++) {
      final c = p.clips[i];
      if (t >= starts[i] - 0.05 && t < starts[i] + c.duration + 0.05) ids.add(c.id);
    }
    for (final o in p.overlays) {
      if (o.clip != null && t >= o.start && t < o.end) ids.add(o.clip!.id);
    }
    return ids;
  }

  // ---------------------------------------------------------------- clock

  void play() {
    if (editor.duration <= 0) return;
    if (editor.time >= editor.duration - 0.05) editor.seek(0);
    editor.playing = true;
    _lastTick = DateTime.now();
    editor.refresh();
    sync();
  }

  void pause() {
    editor.playing = false;
    for (final v in _videos.values) {
      if (v.ready) v.ctrl.pause();
    }
    for (final a in _audio.values) {
      a.pause();
    }
    editor.refresh();
  }

  void toggle() => editor.playing ? pause() : play();

  /// Called every frame by the editor's Ticker.
  void tick() {
    if (!editor.playing) return;
    final now = DateTime.now();
    final dt = now.difference(_lastTick ?? now).inMicroseconds / 1e6;
    _lastTick = now;
    var nt = editor.time + dt;
    if (nt >= editor.duration) {
      editor.seek(editor.duration);
      pause();
      return;
    }
    // Follow the playing main video so picture, its sound and the playhead never
    // drift apart (re-seeking a playing video/audio is what causes audio glitches).
    final vt = _videoClockAt(nt);
    if (vt != null && (vt - nt).abs() < 0.25 && vt >= editor.time) nt = vt;
    editor.time = nt;
    editor.refresh();
    sync();
  }

  /// Timeline time derived from the main video under [t], or null when unusable.
  double? _videoClockAt(double t) {
    final i = p.clipIndexAt(t);
    if (i < 0) return null;
    final c = p.clips[i];
    if (c.isImage) return null;
    final v = _videos[c.id];
    if (v == null || !v.ready || !v.ctrl.value.isPlaying) return null;
    final local = t - p.clipStarts()[i];
    final sp = c.speedAtLocal(local);
    if (sp < 0.25 || sp > 4.0) return null; // preview speed is clamped; video can't be the clock
    final src = v.ctrl.value.position.inMicroseconds / 1e6 - c.trimStart;
    return p.clipStarts()[i] + c.localAtSourceOffset(src.clamp(0.0, c.trimmedSource));
  }

  /// Bring all players in line with the playhead.
  void sync() {
    final active = _activeVideoIds();
    final allClips = [...p.clips, ...p.overlays.map((o) => o.clip).whereType<MediaClip>()];
    for (final c in allClips) {
      if (c.isImage) continue;
      final isActive = active.contains(c.id);
      if (!isActive) {
        final v = _videos[c.id];
        if (v != null && v.ready && v.ctrl.value.isPlaying) v.ctrl.pause();
        continue;
      }
      videoFor(c);
      final v = _videos[c.id];
      if (v == null || !v.ready) continue;
      _seekVideo(c, v);
      // The clip's own sound plays from its video player (in sync with the picture).
      final isMain = editor.indexOfClip(c.id) >= 0;
      final vol = c.hasAudio ? (c.volume * (isMain ? p.mainVolume : 1.0)).clamp(0.0, 1.0) : 0.0;
      if ((v.ctrl.value.volume - vol).abs() > 0.01) v.ctrl.setVolume(vol);
      if (editor.playing) {
        final local = _localTime(c);
        final sp = c.speedAtLocal(local).clamp(0.25, 4.0);
        if ((v.ctrl.value.playbackSpeed - sp).abs() > 0.01) v.ctrl.setPlaybackSpeed(sp);
        if (!v.ctrl.value.isPlaying) v.ctrl.play();
      } else if (v.ctrl.value.isPlaying) {
        v.ctrl.pause();
      }
    }
    _syncAudio();
  }

  double _localTime(MediaClip c) {
    final i = editor.indexOfClip(c.id);
    if (i >= 0) return editor.time - p.clipStarts()[i];
    final o = p.overlays.where((o) => o.clip?.id == c.id).firstOrNull;
    return o == null ? 0 : editor.time - o.start;
  }

  // ---------------------------------------------------------------- audio
  // Main clip audio uses separate AudioPlayers on the clip file so volume and
  // mixing behave like the export (video players stay muted).

  Future<AudioPlayer> _player(String id, String path) async {
    var pl = _audio[id];
    if (pl != null && _audioPaths[id] == path) return pl;
    await pl?.dispose();
    pl = AudioPlayer();
    await pl.setReleaseMode(ReleaseMode.stop);
    await pl.setPlayerMode(PlayerMode.mediaPlayer);
    final src = path.startsWith('assets/') ? AssetSource(path.substring(7)) : DeviceFileSource(path);
    await pl.setSource(src);
    _audio[id] = pl;
    _audioPaths[id] = path;
    return pl;
  }

  final _audioBusy = <String>{};
  final _audioChecked = <String, DateTime>{};
  final _audioVol = <String, double>{};

  void _syncAudio() {
    final t = editor.time;
    final wanted = <String, (String path, double srcPos, double vol, double rate)>{};
    for (final a in p.audio) {
      if (t >= a.start && t < a.end) {
        final local = t - a.start;
        var vol = a.volume;
        if (a.fadeIn > 0 && local < a.fadeIn) vol *= local / a.fadeIn;
        if (a.fadeOut > 0 && a.duration - local < a.fadeOut) vol *= (a.duration - local) / a.fadeOut;
        wanted['a_${a.id}'] = (a.path, a.trimStart + local, math.min(1.0, vol), 1.0);
      }
    }
    // Stop players that are no longer wanted.
    for (final e in _audio.entries) {
      if (!wanted.containsKey(e.key) || !editor.playing) {
        if (e.value.state == PlayerState.playing) e.value.pause();
      }
    }
    if (!editor.playing) return;
    final now = DateTime.now();
    for (final e in wanted.entries) {
      if (_audioBusy.contains(e.key)) continue;
      // Running players are checked a few times per second, not every frame.
      final running = _audio[e.key]?.state == PlayerState.playing;
      final last = _audioChecked[e.key];
      final fadeChange = (e.value.$3 - (_audioVol[e.key] ?? -1)).abs() > 0.05;
      if (running && !fadeChange && last != null && now.difference(last).inMilliseconds < 400) continue;
      _audioChecked[e.key] = now;
      _audioBusy.add(e.key);
      () async {
        try {
          final pl = await _player(e.key, e.value.$1);
          if ((e.value.$3 - (_audioVol[e.key] ?? -1)).abs() > 0.01) {
            _audioVol[e.key] = e.value.$3;
            await pl.setVolume(e.value.$3);
          }
          final target = (e.value.$2 * 1000).round();
          if (pl.state != PlayerState.playing) {
            await pl.seek(Duration(milliseconds: target));
          } else {
            final pos = (await pl.getCurrentPosition())?.inMilliseconds ?? target;
            if ((pos - target).abs() > 400) await pl.seek(Duration(milliseconds: target));
          }
          if (pl.state != PlayerState.playing && editor.playing) {
            await pl.setPlaybackRate(e.value.$4);
            await pl.resume();
          }
        } catch (err) {
          debugPrint('audio sync: $err');
        } finally {
          _audioBusy.remove(e.key);
        }
      }();
    }
  }

  @override
  void dispose() {
    _disposed = true;
    for (final v in _videos.values) {
      v.dispose();
    }
    for (final a in _audio.values) {
      a.dispose();
    }
    super.dispose();
  }
}

class _PooledVideo {
  _PooledVideo(this.path, this.ctrl);
  final String path;
  final VideoPlayerController ctrl;
  bool ready = false;
  DateTime lastUsed = DateTime.now();
  void dispose() => ctrl.dispose();
}
