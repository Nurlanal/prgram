// AI tools hub, auto captions, AI cut, canvas (ratio/background).
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../../core/l10n/app_strings.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/catalogs/content_catalog.dart';
import '../../../data/models/project.dart';
import '../../../data/repositories/project_repository.dart';
import '../../../services/ai/caption_service.dart';
import '../editor_controller.dart';
import 'audio_panels.dart';
import 'common.dart';

void openAiTools(BuildContext context, EditorController ed, {required void Function(String mode) startRegion}) {
  Future<void> run(Future<bool> Function() job) async {
    if (ed.targetClip == null) {
      toast(context, tr('selectClipFirst'));
      return;
    }
    final ok = await job();
    if (context.mounted) toast(context, ok ? tr('success') : tr('failed'));
  }

  final tools = <(IconData, String, bool, VoidCallback)>[
    (Icons.closed_caption, tr('ed.captions'), false, () => openCaptions(context, ed)),
    (Icons.record_voice_over, tr('ed.tts'), true, () => openTts(context, ed)),
    (Icons.content_cut, tr('ed.aiCut'), true, () => openAiCut(context, ed)),
    (Icons.multitrack_audio, tr('ed.beats'), false, () async {
      final n = await ed.autoBeat();
      if (context.mounted) toast(context, '$n ${tr('ed.beatsFound')}');
    }),
    (Icons.hd, tr('ed.enhance'), true, () => run(ed.enhance)),
    (Icons.graphic_eq, tr('ed.voiceEnhance'), true, () {
      final c = ed.targetClip;
      final a = ed.selectedAudio;
      if (c == null && a == null) return toast(context, tr('selectClipFirst'));
      ed.edit(() => c != null ? c.voiceEnhance = true : a!.enhance = true);
      toast(context, tr('success'));
    }),
    (Icons.person_remove, tr('ed.cutout'), true, () async {
      final ok = await ed.cutout();
      if (context.mounted) toast(context, ok ? tr('success') : tr('ed.cutoutPhotoOnly'));
    }),
    (Icons.video_stable, tr('ed.stabilize'), true, () => run(ed.stabilize)),
    (Icons.slow_motion_video, tr('ed.slowmo'), true, () => run(ed.smoothSlowmo)),
    (Icons.auto_fix_high, tr('ed.removeObject'), true, () {
      if (ed.targetClip == null) return toast(context, tr('selectClipFirst'));
      startRegion('remove');
    }),
    (Icons.track_changes, tr('ed.track'), true, () {
      final o = ed.selectedOverlay;
      if (o == null || o.kind == OverlayKind.pip) return toast(context, '${tr('ed.text')} / ${tr('ed.stickers')}');
      startRegion('track');
    }),
  ];
  showToolSheet<void>(context, editor: ed, title: tr('ed.ai'), heightFactor: .45, builder: (ctx) {
    return GridView.count(
      crossAxisCount: 4,
      padding: const EdgeInsets.all(12),
      mainAxisSpacing: 10,
      childAspectRatio: .85,
      children: [
        for (final t in tools)
          InkWell(
            onTap: () {
              if (!proGate(context, t.$3)) return;
              Navigator.pop(ctx);
              t.$4();
            },
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              Stack(children: [
                Container(
                  width: 54,
                  height: 54,
                  decoration: BoxDecoration(gradient: NurColors.gradient, borderRadius: BorderRadius.circular(16)),
                  child: Icon(t.$1, color: Colors.white),
                ),
                if (t.$3) const Positioned(right: 0, top: 0, child: ProBadge(small: true)),
              ]),
              const SizedBox(height: 6),
              Text(t.$2, style: const TextStyle(fontSize: 11), textAlign: TextAlign.center, maxLines: 2),
            ]),
          ),
      ],
    );
  });
}

void openCaptions(BuildContext context, EditorController ed) {
  var locale = switch (AppStrings.current) { 'az' => 'az-AZ', 'ru' => 'ru-RU', _ => 'en-US' };
  var preset = TextPresets.captionStyles.first.id;
  showToolSheet<void>(context, editor: ed, title: tr('ed.captions'), heightFactor: .5, builder: (ctx) {
    return StatefulBuilder(builder: (ctx, setState) {
      final hasCaptions = ed.project.overlays.any((o) => o.text?.isCaption ?? false);
      return ListView(padding: const EdgeInsets.symmetric(horizontal: 16), children: [
        Text(tr('ed.captionLang'), style: const TextStyle(color: NurColors.textDim)),
        DropdownButton<String>(
          isExpanded: true,
          value: locale,
          items: [for (final l in CaptionService.languages) DropdownMenuItem(value: l.$1, child: Text(l.$2))],
          onChanged: (v) => setState(() => locale = v!),
        ),
        const SizedBox(height: 8),
        Text(tr('ed.captionStyle'), style: const TextStyle(color: NurColors.textDim)),
        const SizedBox(height: 6),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final p in TextPresets.captionStyles)
            ChoiceChip(
              label: Text(p.name),
              selected: preset == p.id,
              onSelected: (_) {
                setState(() => preset = p.id);
                if (hasCaptions) ed.restyleCaptions(p.id);
              },
            ),
        ]),
        const SizedBox(height: 16),
        GradientButton(
          label: tr('ed.generate'),
          icon: Icons.auto_awesome,
          expand: true,
          onPressed: () async {
            Navigator.pop(ctx);
            final n = await ed.autoCaptions(locale, preset);
            if (context.mounted) toast(context, n == 0 ? tr('ed.captionsNone') : '$n ${tr('ed.captionsAdded')}');
          },
        ),
        const SizedBox(height: 10),
        const Text(
          'On-device speech recognition. For Azerbaijani, install the language in the phone\'s speech settings '
          '(Android: Settings → System → Languages → On-device speech recognition).',
          style: TextStyle(fontSize: 11, color: NurColors.textDim),
        ),
      ]);
    });
  });
}

void openAiCut(BuildContext context, EditorController ed) {
  showToolSheet<void>(context, editor: ed, title: tr('ed.aiCut'), heightFactor: .3, builder: (ctx) {
    return ListView(children: [
      ListTile(
        leading: const Icon(Icons.volume_off),
        title: Text(tr('ed.removeSilence')),
        onTap: () async {
          Navigator.pop(ctx);
          final n = await ed.removeSilence();
          if (context.mounted) toast(context, '$n ${tr('ed.silenceRemoved')}');
        },
      ),
      ListTile(
        leading: const Icon(Icons.star),
        title: Text(tr('ed.bestMoments')),
        onTap: () async {
          Navigator.pop(ctx);
          final n = await ed.bestMoments();
          if (context.mounted) toast(context, '$n ${tr('ed.highlights')}');
        },
      ),
    ]);
  });
}

// ------------------------------------------------------------------ Canvas

void openRatio(BuildContext context, EditorController ed) {
  showToolSheet<void>(context, editor: ed, title: tr('ed.ratio'), heightFactor: .25, builder: (_) {
    return Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
      for (final r in CanvasRatio.values)
        GestureDetector(
          onTap: () => ed.edit(() => ed.project.ratio = r),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(
              width: 40 * (r.value > 1 ? 1 : r.value),
              height: 40 / (r.value > 1 ? r.value : 1),
              decoration: BoxDecoration(
                border: Border.all(color: ed.project.ratio == r ? NurColors.pink : Colors.white54, width: 2),
                borderRadius: BorderRadius.circular(4),
              ),
            ),
            const SizedBox(height: 6),
            Text(r.label, style: TextStyle(color: ed.project.ratio == r ? NurColors.pink : Colors.white)),
          ]),
        ),
    ]);
  });
}

void openBackground(BuildContext context, EditorController ed) {
  showToolSheet<void>(context, editor: ed, title: tr('ed.background'), heightFactor: .36, builder: (_) {
    final b = ed.project.background;
    return ListView(children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: SegmentedButton<BackgroundType>(
          segments: [
            ButtonSegment(value: BackgroundType.color, label: Text(tr('ed.canvasColor'))),
            ButtonSegment(value: BackgroundType.blur, label: Text(tr('ed.canvasBlur'))),
            ButtonSegment(value: BackgroundType.image, label: Text(tr('ed.canvasImage'))),
          ],
          selected: {b.type},
          onSelectionChanged: (s) async {
            if (s.first == BackgroundType.image) {
              final x = await ImagePicker().pickImage(source: ImageSource.gallery);
              if (x == null) return;
              final local = ProjectRepository.newFile(ed.project.id, 'jpg');
              await x.saveTo(local);
              ed.edit(() {
                b.type = BackgroundType.image;
                b.imagePath = local;
              });
            } else {
              ed.edit(() => b.type = s.first);
            }
          },
        ),
      ),
      const SizedBox(height: 12),
      if (b.type == BackgroundType.color) ColorRow(selected: b.color, onPick: (v) => ed.edit(() => b.color = v | 0xFF000000)),
      if (b.type == BackgroundType.blur)
        LabeledSlider(
          label: tr('intensity'),
          value: b.blur,
          min: 2,
          max: 60,
          onChanged: (v) => ed.live(() => b.blur = v),
          onEnd: ed.endEdit,
        ),
    ]);
  });
}
