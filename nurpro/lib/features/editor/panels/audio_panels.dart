// Audio: music library, sound effects, device import, voice-over, AI speech.
import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/material.dart';
import 'package:record/record.dart';

import '../../../core/l10n/app_strings.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/catalogs/audio_catalog.dart';
import '../../../data/models/project.dart';
import '../../../data/repositories/project_repository.dart';
import '../../../services/ai/tts_service.dart';
import '../../../services/media/media_importer.dart';
import '../../../services/remote/remote_service.dart';
import '../editor_controller.dart';
import 'common.dart';

void openAudioMenu(BuildContext context, EditorController ed) {
  showToolSheet<void>(context, editor: ed, title: tr('ed.audio'), heightFactor: .32, builder: (ctx) {
    Widget item(IconData i, String l, VoidCallback f) => InkWell(
          onTap: () {
            Navigator.pop(ctx);
            f();
          },
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(
              width: 54,
              height: 54,
              decoration: BoxDecoration(color: NurColors.surface2, borderRadius: BorderRadius.circular(14)),
              child: Icon(i, color: Colors.white),
            ),
            const SizedBox(height: 6),
            Text(l, style: const TextStyle(fontSize: 11), textAlign: TextAlign.center),
          ]),
        );
    return GridView.count(crossAxisCount: 4, padding: const EdgeInsets.all(12), mainAxisSpacing: 12, children: [
      item(Icons.library_music, tr('ed.music'), () => openLibrary(context, ed, music: true)),
      item(Icons.graphic_eq, tr('ed.sfx'), () => openLibrary(context, ed, music: false)),
      item(Icons.folder_open, tr('ed.importAudio'), () async {
        final files = await MediaImporter.pickAudio();
        if (files.isNotEmpty) await ed.addAudio(files.first, AudioKind.music);
      }),
      item(Icons.mic, tr('ed.record'), () => openRecorder(context, ed)),
      item(Icons.record_voice_over, tr('ed.tts'), () => openTts(context, ed)),
      item(Icons.call_split, tr('ed.extractAudio'), () async {
        if (ed.selectedClip == null) return toast(context, tr('selectClipFirst'));
        final ok = await ed.extractAudio();
        if (context.mounted) toast(context, ok ? tr('success') : tr('failed'));
      }),
      item(Icons.multitrack_audio, tr('ed.beats'), () async {
        final n = await ed.autoBeat();
        if (context.mounted) toast(context, '$n ${tr('ed.beatsFound')}');
      }),
    ]);
  });
}

void openLibrary(BuildContext context, EditorController ed, {required bool music}) {
  final player = AudioPlayer();
  String? playing;
  // Built-in tracks plus anything published from the admin panel.
  List<AudioAsset> all() => music
      ? [...RemoteService.instance.music, ...MusicCatalog.tracks]
      : [...RemoteService.instance.sfx, ...SfxCatalog.effects];
  List<String> categories() => music
      ? {...RemoteService.instance.music.map((e) => e.category), ...MusicCatalog.moods}.toList()
      : all().map((e) => e.category).toSet().toList();
  var cat = categories().first;
  var downloading = false;
  showToolSheet<void>(context, editor: ed, title: music ? tr('ed.music') : tr('ed.sfx'), heightFactor: .55, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      final cats = categories();
      if (!cats.contains(cat)) cat = cats.first;
      final list = all().where((t) => t.category == cat).toList();
      return Column(children: [
        CategoryChips(items: cats, selected: cat, onSelect: (v) => setState(() => cat = v)),
        Expanded(
          child: ListView(children: [
            for (final t in list)
              ListTile(
                leading: IconButton(
                  icon: Icon(playing == t.id ? Icons.pause_circle : Icons.play_circle, size: 34, color: NurColors.pink),
                  onPressed: () async {
                    if (playing == t.id) {
                      await player.stop();
                      setState(() => playing = null);
                    } else {
                      await player.play(t.asset.startsWith('http') ? UrlSource(t.asset) : AssetSource(t.asset.substring(7)));
                      setState(() => playing = t.id);
                    }
                  },
                ),
                title: Row(children: [
                  Flexible(child: Text(t.title)),
                  if (t.pro) const Padding(padding: EdgeInsets.only(left: 6), child: ProBadge(small: true)),
                ]),
                subtitle: Text(
                    '${t.duration.toStringAsFixed(t.duration < 2 ? 1 : 0)}s${t.bpm > 0 ? ' · ${t.bpm} BPM' : ''} · ${t.license}',
                    style: const TextStyle(fontSize: 11, color: NurColors.textDim)),
                trailing: IconButton(
                  icon: downloading
                      ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2))
                      : const Icon(Icons.add_circle, color: Colors.white),
                  onPressed: () async {
                    if (downloading || !proGate(context, t.pro)) return;
                    await player.stop();
                    var path = t.asset;
                    if (path.startsWith('http')) {
                      setState(() => downloading = true);
                      try {
                        path = await RemoteService.instance.localFile(path);
                      } catch (_) {
                        if (ctx.mounted) {
                          setState(() => downloading = false);
                          toast(context, tr('failed'));
                        }
                        return;
                      }
                    }
                    await ed.addAudio(path, music ? AudioKind.music : AudioKind.sfx,
                        title: t.title, sourceDuration: t.duration);
                    if (ctx.mounted) Navigator.pop(ctx);
                  },
                ),
              ),
          ]),
        ),
      ]);
    });
  }).whenComplete(player.dispose);
}

// --------------------------------------------------------------- Voice-over

void openRecorder(BuildContext context, EditorController ed) {
  final rec = AudioRecorder();
  var recording = false;
  var seconds = 0;
  Timer? timer;
  String? path;
  final startAt = ed.time;
  showToolSheet<void>(context, editor: ed, title: tr('ed.record'), heightFactor: .32, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      Future<void> toggle() async {
        if (!recording) {
          if (!await rec.hasPermission()) {
            if (context.mounted) toast(context, 'Microphone permission denied');
            return;
          }
          path = ProjectRepository.newFile(ed.project.id, 'm4a');
          await rec.start(const RecordConfig(encoder: AudioEncoder.aacLc, sampleRate: 44100, bitRate: 128000), path: path!);
          // Play the project muted so the user can time the voice-over.
          seconds = 0;
          timer = Timer.periodic(const Duration(seconds: 1), (_) => setState(() => seconds++));
          setState(() => recording = true);
        } else {
          timer?.cancel();
          final p = await rec.stop();
          setState(() => recording = false);
          if (p != null) {
            ed.seek(startAt);
            await ed.addAudio(p, AudioKind.voiceover, title: tr('ed.record'));
          }
          if (ctx.mounted) Navigator.pop(ctx);
        }
      }

      return Column(mainAxisAlignment: MainAxisAlignment.center, children: [
        Text(recording ? '00:${seconds.toString().padLeft(2, '0')}' : fmtTime(startAt),
            style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
        const SizedBox(height: 12),
        GestureDetector(
          onTap: toggle,
          child: Container(
            width: 76,
            height: 76,
            decoration: BoxDecoration(
              gradient: recording ? null : NurColors.gradient,
              color: recording ? Colors.red : null,
              shape: BoxShape.circle,
            ),
            child: Icon(recording ? Icons.stop : Icons.mic, size: 36, color: Colors.white),
          ),
        ),
        const SizedBox(height: 10),
        Text(recording ? tr('ed.recording') : tr('ed.tapToRecord'), style: const TextStyle(color: NurColors.textDim)),
      ]);
    });
  }).whenComplete(() async {
    timer?.cancel();
    if (await rec.isRecording()) await rec.stop();
    rec.dispose();
  });
}

// ---------------------------------------------------------------- AI speech

void openTts(BuildContext context, EditorController ed) {
  if (!proGate(context, true)) return;
  final text = TextEditingController();
  const langs = [('az', 'az-AZ', 'Azərbaycanca'), ('en', 'en-US', 'English'), ('ru', 'ru-RU', 'Русский'), ('tr', 'tr-TR', 'Türkçe')];
  var lang = langs.firstWhere((l) => l.$1 == AppStrings.current, orElse: () => langs[1]);
  var voices = <TtsVoice>[];
  TtsVoice? voice;
  var rate = .5, pitch = 1.0;
  var loaded = false;
  showToolSheet<void>(context, editor: ed, title: tr('ed.tts'), heightFactor: .62, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      if (!loaded) {
        loaded = true;
        TtsService.instance.voices(lang.$1).then((v) => setState(() {
              voices = v;
              voice = v.isEmpty ? null : v.first;
            }));
      }
      return ListView(padding: const EdgeInsets.symmetric(horizontal: 16), children: [
        TextField(
          controller: text,
          minLines: 2,
          maxLines: 4,
          decoration: InputDecoration(
            hintText: tr('ed.enterText'),
            filled: true,
            fillColor: NurColors.surface2,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
          ),
        ),
        const SizedBox(height: 10),
        Wrap(spacing: 6, children: [
          for (final l in langs)
            ChoiceChip(
              label: Text(l.$3),
              selected: l == lang,
              onSelected: (_) => setState(() {
                lang = l;
                loaded = false;
              }),
            ),
        ]),
        const SizedBox(height: 6),
        if (voices.isEmpty)
          const Text('Default device voice', style: TextStyle(color: NurColors.textDim, fontSize: 12))
        else
          DropdownButton<TtsVoice>(
            isExpanded: true,
            value: voice,
            items: [for (final v in voices) DropdownMenuItem(value: v, child: Text(v.label))],
            onChanged: (v) => setState(() => voice = v),
          ),
        Slider(value: rate, min: .1, max: 1, onChanged: (v) => setState(() => rate = v)),
        Text('${tr('ed.rate')}: ${rate.toStringAsFixed(2)}', style: const TextStyle(fontSize: 12, color: NurColors.textDim)),
        Slider(value: pitch, min: .5, max: 2, onChanged: (v) => setState(() => pitch = v)),
        Text('${tr('ed.pitch')}: ${pitch.toStringAsFixed(2)}', style: const TextStyle(fontSize: 12, color: NurColors.textDim)),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(
            child: OutlinedButton.icon(
              icon: const Icon(Icons.play_arrow),
              label: Text(tr('ed.preview')),
              onPressed: () => TtsService.instance.speak(text.text, voice: voice, language: lang.$2, rate: rate, pitch: pitch),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: GradientButton(
              label: tr('ed.addToTimeline'),
              onPressed: () async {
                if (text.text.trim().isEmpty) return;
                final out = ProjectRepository.newFile(ed.project.id, 'm4a');
                final ok = await TtsService.instance
                    .synthesize(text.text, out, voice: voice, language: lang.$2, rate: rate, pitch: pitch);
                if (!ok) {
                  if (context.mounted) toast(context, tr('failed'));
                  return;
                }
                await ed.addAudio(out, AudioKind.tts, title: text.text.length > 20 ? '${text.text.substring(0, 20)}…' : text.text);
                if (ctx.mounted) Navigator.pop(ctx);
              },
            ),
          ),
        ]),
      ]);
    });
  }).whenComplete(TtsService.instance.stop);
}
