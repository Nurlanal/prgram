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
import '../../services/media/proxy_cache.dart';
import 'editor_controller.dart';

class PlaybackEngine extends ChangeNotifier {
  PlaybackEngine(this.editor) {
    ProxyCache.instance.addListener(_onProxy);
  }
  final EditorController editor;

  // A preview copy finished: swap it in at the next pause (or right away when paused).
  void _onProxy() {
    if (_disposed) return;
    if (!editor.playing) notifyListeners();
  }

  final _videos = <String, _PooledVideo>{}; // key: clip id
  final _audio = <String, AudioPlayer>{}; // key: audio clip id
  final _audioPaths = <String, String>{};
  static const _maxVideos = 5;

  DateTime? _lastTick;
  String? _clockClipId; // main clip whose video currently drives the playhead
  double _waited = 0; // seconds the clock has waited for a starting video
  bool _disposed = false;

  Project get p => editor.project;

  // --------------------------------------------------------------- videos

  /// Initialized controller for [c] (null while loading).
  VideoPlayerController? videoFor(MediaClip c) {
    if (c.isImage) return null;
    final want = ProxyCache.instance.previewPath(c.path, c.width, c.height);
    final pv = _videos[c.id];
    // Keep the running player while playing; switch to the proxy at the next pause.
    if (pv != null && pv.source == c.path && (pv.path == want || (editor.playing && pv.ready))) {
      pv.lastUsed = DateTime.now();
      if (pv.ready) return pv.ctrl;
      final old = _videos['${c.id}#old'];
      return old != null && old.ready ? old.ctrl : null;
    }
    // While swapping to the proxy keep showing the old frame until the new one is ready.
    final ctrl = VideoPlayerController.file(File(want), videoPlayerOptions: VideoPlayerOptions(mixWithOthers: true));
    final entry = _PooledVideo(want, ctrl)..source = c.path;
    final old = pv != null && pv.source == c.path && pv.ready ? pv : null;
    if (old == null) pv?.dispose();
    if (old != null) {
      _videos['${c.id}#old'] = old;
    }
    _videos[c.id] = entry;
    ctrl.initialize().then((_) {
      if (_disposed) return;
      entry.ready = true;
      ctrl.setVolume(0); // sync() sets the clip's volume
      _seekVideo(c, entry, force: true);
      _videos.remove('${c.id}#old')?.dispose();
      notifyListeners();
    }).catchError((Object e) {
      debugPrint('video init failed: $e');
      if (_disposed || want == c.path) return;
      // Broken preview copy: go back to the original file.
      ProxyCache.instance.reject(c.path);
      if (_videos[c.id] == entry) _videos.remove(c.id);
      entry.dispose();
      final o = _videos.remove('${c.id}#old');
      if (o != null) _videos[c.id] = o;
      notifyListeners();
    });
    _evict();
    return old?.ctrl;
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
    final drift = (v.estimatedPosition - src).abs();
    bool go;
    if (force) {
      go = true;
    } else if (!editor.playing) {
      go = drift > 0.04;
    } else {
      // While playing, a seek makes the decoder stop and rebuffer (a visible
      // hitch), so only correct real desyncs and never more than once a second.
      // The clip that drives the clock is never "behind" by definition.
      final isClock = _clockClipId == c.id;
      final limit = isClock ? 1.5 : 0.6;
      go = drift > limit && DateTime.now().difference(v.lastSeek).inMilliseconds > 1000;
    }
    if (go) {
      final ms = (src * 1000).round();
      v.markSeek(ms);
      v.ctrl.seekTo(Duration(milliseconds: ms));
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
    _waited = 0;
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
    var nt = editor.time + math.min(dt, 0.1);
    if (nt >= editor.duration) {
      editor.seek(editor.duration);
      pause();
      return;
    }
    // The playhead follows the main video instead of a separate timer, so the
    // picture is never re-seeked to "catch up" (that is what made it stutter).
    final (vt, starting) = _videoClockAt(editor.time, nt);
    if (vt != null) {
      _waited = 0;
      if ((vt - nt).abs() < 0.5) {
        // Never step backwards: overlays and the timeline would jitter.
        nt = math.max(editor.time, vt);
      }
    } else if (starting && _waited < 0.5) {
      // Video was told to play but hasn't produced frames yet: hold the clock.
      _waited += dt;
      nt = editor.time;
    }
    editor.time = nt;
    editor.refresh();
    sync();
  }

  /// Timeline time derived from the main video under the playhead, or null when
  /// unusable. `starting` is true when that video is loaded but not running yet.
  (double?, bool) _videoClockAt(double now, double t) {
    _clockClipId = null;
    final i = p.clipIndexAt(t);
    if (i < 0 || p.clipIndexAt(now) != i) return (null, false); // crossing a cut: use the timer
    final c = p.clips[i];
    if (c.isImage) return (null, false);
    final v = _videos[c.id];
    if (v == null || !v.ready) return (null, false);
    final start = p.clipStarts()[i];
    final sp = c.speedAtLocal(t - start);
    if (sp < 0.25 || sp > 4.0) return (null, false); // preview speed is clamped; video can't be the clock
    final val = v.ctrl.value;
    if (!val.isPlaying || val.isBuffering) return (null, val.isPlaying || val.isBuffering);
    _clockClipId = c.id;
    final src = v.estimatedPosition - c.trimStart;
    return (start + c.localAtSourceOffset(src.clamp(0.0, c.trimmedSource)), false);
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
        if (editor.playing && _upcoming(c)) _preload(c);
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
        v.preloaded = false;
        if (!v.ctrl.value.isPlaying) v.ctrl.play();
      } else if (v.ctrl.value.isPlaying) {
        v.ctrl.pause();
      }
    }
    _syncAudio();
  }

  /// Main clip that starts within the next 1.5 s.
  bool _upcoming(MediaClip c) {
    final i = editor.indexOfClip(c.id);
    if (i < 0) return false;
    final until = p.clipStarts()[i] - editor.time;
    return until > 0 && until < 1.5;
  }

  /// Load the next clip and park it on its first frame, so the cut is instant.
  void _preload(MediaClip c) {
    videoFor(c);
    final v = _videos[c.id];
    if (v == null || !v.ready || v.preloaded) return;
    v.preloaded = true;
    final ms = (c.trimStart * 1000).round();
    v.markSeek(ms);
    v.ctrl.seekTo(Duration(milliseconds: ms));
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
    ProxyCache.instance.removeListener(_onProxy);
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
  _PooledVideo(this.path, this.ctrl) {
    ctrl.addListener(_onValue);
  }
  final String path;
  late String source = path; // original media path (path may be its proxy)
  final VideoPlayerController ctrl;
  bool ready = false;
  bool preloaded = false;
  DateTime lastUsed = DateTime.now();
  DateTime lastSeek = DateTime.fromMillisecondsSinceEpoch(0);

  // video_player reports position only every ~100 ms (and late, over a platform
  // channel). Remember when it last changed and extrapolate in between so the
  // playhead moves every frame instead of in steps.
  final _clock = Stopwatch()..start();
  int _posUs = 0;
  int _sampleAtUs = 0;

  void _onValue() {
    final us = ctrl.value.position.inMicroseconds;
    if (us != _posUs) {
      _posUs = us;
      _sampleAtUs = _clock.elapsedMicroseconds;
    }
  }

  /// Best guess of the frame on screen right now, in source seconds.
  double get estimatedPosition {
    final v = ctrl.value;
    var us = _posUs.toDouble();
    if (v.isPlaying && !v.isBuffering) {
      final since = math.min(_clock.elapsedMicroseconds - _sampleAtUs, 250000);
      us += since * v.playbackSpeed;
    }
    return us / 1e6;
  }

  void markSeek(int ms) {
    lastSeek = DateTime.now();
    _posUs = ms * 1000;
    _sampleAtUs = _clock.elapsedMicroseconds;
  }

  void dispose() {
    ctrl.removeListener(_onValue);
    ctrl.dispose();
  }
}
