// Unit tests for the FFmpeg graph builder. When a desktop `ffmpeg` is on PATH,
// the generated command is executed on synthetic media to prove the graph is valid.
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:nurpro/data/models/project.dart';
import 'package:nurpro/services/export/composition_builder.dart';

bool get hasFfmpeg {
  try {
    return Process.runSync('ffmpeg', ['-version']).exitCode == 0;
  } catch (_) {
    return false;
  }
}

Future<void> ff(List<String> args) async {
  final r = await Process.run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
  if (r.exitCode != 0) throw Exception('ffmpeg failed: ${r.stderr}');
}

void main() {
  late Directory dir;
  setUpAll(() async {
    dir = await Directory.systemTemp.createTemp('nurpro_test');
    if (!hasFfmpeg) return;
    await ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=4', '-f', 'lavfi', '-i', 'sine=f=440:d=4',
      '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '${dir.path}/a.mp4']);
    await ff(['-f', 'lavfi', '-i', 'testsrc=s=360x640:r=30:d=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '${dir.path}/b.mp4']);
    await ff(['-f', 'lavfi', '-i', 'color=c=red:s=400x300', '-frames:v', '1', '${dir.path}/c.png']);
    await ff(['-f', 'lavfi', '-i', 'color=c=white@0.8:s=200x80,format=rgba', '-frames:v', '1', '${dir.path}/text.png']);
    await ff(['-f', 'lavfi', '-i', 'sine=f=220:d=6', '-c:a', 'aac', '${dir.path}/music.m4a']);
  });

  Project sample() {
    final a = MediaClip(id: 'a', path: '${dir.path}/a.mp4', kind: MediaKind.video, sourceDuration: 4, width: 640, height: 360, hasAudio: true)
      ..trimStart = 0.5
      ..filterId = 'peach'
      ..adjust.warmth = 30
      ..hsl['blue'] = HslValue(hue: 20, saturation: 30)
      ..transition = TransitionSpec('zoomin', duration: 0.5)
      ..animIn = AnimSpec('zoom_in');
    final b = MediaClip(id: 'b', path: '${dir.path}/b.mp4', kind: MediaKind.video, sourceDuration: 3, width: 360, height: 640)
      ..speed = 2
      ..crop = NRect(0.1, 0.1, 0.8, 0.8)
      ..rotation = 90
      ..flipH = true
      ..mask = MaskData(shape: MaskShape.heart)
      ..curve = [SpeedPoint(0, 0.5), SpeedPoint(1, 2)];
    final c = MediaClip(id: 'c', path: '${dir.path}/c.png', kind: MediaKind.image, sourceDuration: 2, width: 400, height: 300)
      ..animOut = AnimSpec('fade_out');
    return Project(
      id: 'p',
      name: 't',
      background: CanvasBackground(type: BackgroundType.blur),
      clips: [a, b, c],
      overlays: [
        OverlayItem(id: 't1', kind: OverlayKind.text, start: 0.5, duration: 3, keyframes: [
          Keyframe(time: 0, x: .2, y: .2, scale: 1, rotation: 0),
          Keyframe(time: 1.5, x: .8, y: .5, scale: 1.5, rotation: 45),
          Keyframe(time: 3, x: .5, y: .8, scale: .7, rotation: 0),
        ], animIn: AnimSpec('slide_l_in'), animLoop: AnimSpec('pulse', duration: 1)),
        OverlayItem(id: 'pip', kind: OverlayKind.pip, start: 1, duration: 2, layer: 1,
            clip: MediaClip(id: 'pc', path: '${dir.path}/a.mp4', kind: MediaKind.video, sourceDuration: 4, width: 640, height: 360, hasAudio: true)
              ..chroma = ChromaKey()
              ..mask = MaskData(shape: MaskShape.circle),
            base: Keyframe(x: .7, y: .3, scale: .8, opacity: .9)),
      ],
      audio: [AudioClip(id: 'm', path: '${dir.path}/music.m4a', kind: AudioKind.music, start: 0.5, sourceDuration: 6, fadeIn: 1, fadeOut: 1, voiceEffect: 'robot', enhance: true)],
      effects: [
        EffectClip(id: 'e1', effectId: 'shake', start: 0.2, duration: 1),
        EffectClip(id: 'e2', effectId: 'glitch', start: 2, duration: 1),
        EffectClip(id: 'e3', effectId: 'dizzy', start: 3, duration: 1),
        EffectClip(id: 'e4', effectId: 'pixel', start: 4, duration: 1),
      ],
    );
  }

  test('timeline math', () {
    final p = sample();
    expect(p.clips[1].effectiveSpeed, greaterThan(0.5));
    expect(p.clipStarts().length, 3);
    expect(p.duration, closeTo(p.clips.fold<double>(0, (s, c) => s + c.duration) - 0.5, 1e-6));
    expect(CompositionBuilder.atempoChain(0.2), ['atempo=0.5', 'atempo=0.5', 'atempo=0.8000']);
    expect(CanvasRatio.r9x16.sizeFor(1080), (1080, 1920));
    expect(CanvasRatio.r16x9.sizeFor(720), (1280, 720));
  });

  test('keyframe expression', () {
    final e = CompositionBuilder.keyframeExpr([Keyframe(time: 0, x: 0), Keyframe(time: 2, x: 1)], 1, (k) => k.x);
    expect(e, contains('if(lt(t,3.0000)'));
  });

  test('ffmpeg graph runs', () async {
    final p = sample();
    final cmd = CompositionBuilder(
      project: p,
      settings: ExportSettings(shortSide: 360, fps: 30, watermark: true, outPath: '${dir.path}/out.mp4'),
      overlayImages: {'t1': '${dir.path}/text.png'},
      workDir: dir.path,
      watermarkPath: '${dir.path}/text.png',
    ).build();
    expect(cmd.masks.length, 2);
    if (!hasFfmpeg) return;
    for (final m in cmd.masks) {
      await ff(['-f', 'lavfi', '-i', 'color=c=white:s=${m.width}x${m.height}', '-frames:v', '1', m.path]);
    }
    final r = await Process.run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...cmd.softwareArgs]);
    if (r.exitCode != 0) {
      // ignore: avoid_print
      print(cmd.softwareArgs.join(' '));
    }
    expect(r.exitCode, 0, reason: r.stderr.toString());
    final probe = await Process.run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', '${dir.path}/out.mp4']);
    expect(double.parse(probe.stdout.toString().trim()), closeTo(cmd.duration, 0.2));
  }, timeout: const Timeout(Duration(minutes: 3)));
}
