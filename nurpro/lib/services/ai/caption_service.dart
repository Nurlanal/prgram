// Auto captions (speech-to-text).
//
// Pipeline:
//  1. FFmpeg silencedetect splits the audio into speech phrases (≤ 6 s each),
//     which gives every caption its start/end time.
//  2. Each phrase is cut to a 16 kHz mono WAV and sent to the platform speech
//     recognizer through the `nurpro/speech` channel:
//       • Android 13+: android.speech.SpeechRecognizer with EXTRA_AUDIO_SOURCE
//         (on-device recognizer when the language pack is installed).
//       • iOS: SFSpeechURLRecognitionRequest (on-device when supported).
//  3. Results become editable caption text overlays.
//
// The [SpeechEngine] interface lets you plug a different engine (e.g. a
// Whisper model) without touching the editor.
import 'dart:io';

import 'package:flutter/services.dart';

import '../media/ffmpeg_service.dart';

class CaptionSegment {
  CaptionSegment(this.start, this.end, this.text);
  final double start, end;
  final String text;
}

abstract class SpeechEngine {
  Future<bool> isAvailable(String locale);
  Future<String> transcribeWav(String wavPath, String locale);
}

class PlatformSpeechEngine implements SpeechEngine {
  static const _ch = MethodChannel('nurpro/speech');

  @override
  Future<bool> isAvailable(String locale) async {
    try {
      return await _ch.invokeMethod<bool>('isAvailable', {'locale': locale}) ?? false;
    } on PlatformException {
      return false;
    } on MissingPluginException {
      return false;
    }
  }

  @override
  Future<String> transcribeWav(String wavPath, String locale) async {
    final r = await _ch.invokeMethod<String>('transcribe', {'path': wavPath, 'locale': locale});
    return (r ?? '').trim();
  }
}

class CaptionService {
  CaptionService({SpeechEngine? engine}) : engine = engine ?? PlatformSpeechEngine();
  final SpeechEngine engine;

  /// Supported spoken languages (BCP-47).
  static const languages = <(String, String)>[
    ('az-AZ', 'Azərbaycanca'),
    ('en-US', 'English'),
    ('ru-RU', 'Русский'),
    ('tr-TR', 'Türkçe'),
    ('de-DE', 'Deutsch'),
    ('fr-FR', 'Français'),
    ('es-ES', 'Español'),
    ('ar-SA', 'العربية'),
    ('uk-UA', 'Українська'),
    ('ka-GE', 'ქართული'),
  ];

  /// Splits speech in [mediaPath] (source range [from]..[from+dur]) into phrases.
  Future<List<(double, double)>> phrases(String mediaPath, double from, double dur) async {
    final ff = FfmpegService.instance;
    final tmp = '${Directory.systemTemp.path}/phr_${DateTime.now().microsecondsSinceEpoch}.m4a';
    await ff.run(['-ss', from.toStringAsFixed(3), '-t', dur.toStringAsFixed(3), '-i', mediaPath, '-vn', '-c:a', 'aac', tmp],
        collectLogs: false);
    final silences = await ff.detectSilence(tmp, noiseDb: -32, minDur: 0.35);
    try {
      File(tmp).deleteSync();
    } catch (_) {}
    // Invert silences → speech ranges.
    final speech = <(double, double)>[];
    var cursor = 0.0;
    for (final s in silences) {
      if (s.$1 - cursor > 0.25) speech.add((cursor, s.$1));
      cursor = s.$2.isFinite ? s.$2 : dur;
    }
    if (dur - cursor > 0.25) speech.add((cursor, dur));
    // Keep phrases short for readable captions.
    final out = <(double, double)>[];
    for (final r in speech) {
      var a = r.$1;
      while (r.$2 - a > 6) {
        out.add((a, a + 4));
        a += 4;
      }
      out.add((a, r.$2));
    }
    return out;
  }

  /// Transcribes [mediaPath] between [from] and [from + dur] (source seconds).
  /// [timelineOffset] maps source time → timeline time; [speed] the clip speed.
  Stream<CaptionSegment> transcribe({
    required String mediaPath,
    required double from,
    required double dur,
    required String locale,
    double timelineOffset = 0,
    double speed = 1,
  }) async* {
    final ranges = await phrases(mediaPath, from, dur);
    final ff = FfmpegService.instance;
    for (final r in ranges) {
      final wav = '${Directory.systemTemp.path}/cap_${DateTime.now().microsecondsSinceEpoch}.wav';
      final ok = await ff.speechChunk(mediaPath, from + r.$1, r.$2 - r.$1 + 0.15, wav);
      if (!ok) continue;
      String text;
      try {
        text = await engine.transcribeWav(wav, locale);
      } catch (_) {
        text = '';
      }
      try {
        File(wav).deleteSync();
      } catch (_) {}
      if (text.isEmpty) continue;
      yield CaptionSegment(timelineOffset + r.$1 / speed, timelineOffset + r.$2 / speed, text);
    }
  }
}
