// AI Speech (text-to-speech) using the device's TTS engines via flutter_tts.
// The synthesized speech is rendered to a file and converted to AAC so it can
// be placed on the timeline like any other audio clip.
import 'dart:async';
import 'dart:io';

import 'package:flutter_tts/flutter_tts.dart';

import '../media/ffmpeg_service.dart';

class TtsVoice {
  TtsVoice(this.name, this.locale);
  final String name, locale;
  Map<String, String> toMap() => {'name': name, 'locale': locale};
  String get label {
    final n = name.replaceAll(RegExp(r'[-_#]'), ' ');
    return n.length > 28 ? '${n.substring(0, 28)}…' : n;
  }
}

class TtsService {
  TtsService._();
  static final instance = TtsService._();
  final _tts = FlutterTts();

  Future<List<TtsVoice>> voices(String languagePrefix) async {
    try {
      final raw = await _tts.getVoices as List<dynamic>? ?? [];
      final list = raw
          .map((e) => Map<String, dynamic>.from(e as Map))
          .map((m) => TtsVoice('${m['name']}', '${m['locale']}'))
          .where((v) => v.locale.toLowerCase().startsWith(languagePrefix.toLowerCase()))
          .toList();
      list.sort((a, b) => a.name.compareTo(b.name));
      return list;
    } catch (_) {
      return [];
    }
  }

  Future<void> speak(String text, {TtsVoice? voice, String? language, double rate = .5, double pitch = 1}) async {
    await _tts.stop();
    if (language != null) await _tts.setLanguage(language);
    if (voice != null) await _tts.setVoice(voice.toMap());
    await _tts.setSpeechRate(rate);
    await _tts.setPitch(pitch);
    await _tts.speak(text);
  }

  Future<void> stop() => _tts.stop();

  /// Synthesizes [text] into an AAC file at [outPath]. Returns true on success.
  Future<bool> synthesize(String text, String outPath,
      {TtsVoice? voice, String? language, double rate = .5, double pitch = 1}) async {
    await _tts.stop();
    if (language != null) await _tts.setLanguage(language);
    if (voice != null) await _tts.setVoice(voice.toMap());
    await _tts.setSpeechRate(rate);
    await _tts.setPitch(pitch);
    await _tts.awaitSynthCompletion(true);
    final raw = Platform.isIOS ? '$outPath.caf' : '$outPath.wav';
    await _tts.synthesizeToFile(text, raw, true);
    // Some engines finish writing slightly after the callback.
    for (var i = 0; i < 30 && !File(raw).existsSync(); i++) {
      await Future<void>.delayed(const Duration(milliseconds: 100));
    }
    if (!File(raw).existsSync()) return false;
    final ok = await FfmpegService.instance.toAac(raw, outPath);
    try {
      File(raw).deleteSync();
    } catch (_) {}
    return ok;
  }
}
