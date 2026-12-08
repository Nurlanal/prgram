// Template detail: pick media for each slot, then build and open the project.
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../data/catalogs/content_catalog.dart';
import '../../data/repositories/project_repository.dart';
import '../../services/media/media_importer.dart';
import '../editor/editor_screen.dart';
import '../editor/panels/common.dart';
import 'template_engine.dart';

class TemplateScreen extends StatefulWidget {
  const TemplateScreen({super.key, required this.template});
  final TemplateDef template;
  @override
  State<TemplateScreen> createState() => _TemplateScreenState();
}

class _TemplateScreenState extends State<TemplateScreen> {
  late final List<String?> picked = List.filled(widget.template.slots.length, null);
  bool building = false;
  double progress = 0;

  Future<void> _pick(int i) async {
    final s = widget.template.slots[i];
    final kind = switch (s.type) { SlotType.video => PickKind.video, SlotType.photo => PickKind.photo, SlotType.any => PickKind.any };
    final r = await MediaImporter.pick(kind, multiple: false);
    if (r.isNotEmpty) setState(() => picked[i] = r.first);
  }

  Future<void> _build() async {
    if (!proGate(context, widget.template.pro)) return;
    setState(() => building = true);
    final repo = context.read<ProjectRepository>();
    final p = await TemplateEngine(repo).build(widget.template.id, picked.whereType<String>().toList(),
        progress: (v) => setState(() => progress = v));
    if (!mounted) return;
    setState(() => building = false);
    if (p == null) return toast(context, tr('failed'));
    await Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => EditorScreen(project: p)));
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.template;
    return Scaffold(
      appBar: AppBar(title: Text(tr(t.titleKey))),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        Container(
          height: 200,
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: t.gradient.map((c) => Color(c)).toList()),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Center(child: Text(t.emoji, style: const TextStyle(fontSize: 80))),
        ),
        const SizedBox(height: 16),
        Text(tr(t.descKey), style: const TextStyle(fontSize: 16)),
        const SizedBox(height: 20),
        Text('${tr('tpl.needs')}:', style: const TextStyle(color: NurColors.textDim)),
        const SizedBox(height: 10),
        Wrap(spacing: 12, runSpacing: 12, children: [
          for (var i = 0; i < t.slots.length; i++)
            GestureDetector(
              onTap: building ? null : () => _pick(i),
              child: Container(
                width: 96,
                height: 120,
                decoration: BoxDecoration(
                  color: NurColors.surface2,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: picked[i] != null ? NurColors.pink : Colors.white12, width: 2),
                ),
                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(
                    picked[i] != null
                        ? Icons.check_circle
                        : (t.slots[i].type == SlotType.photo ? Icons.add_photo_alternate : Icons.video_call),
                    color: picked[i] != null ? NurColors.pink : Colors.white,
                    size: 32,
                  ),
                  const SizedBox(height: 6),
                  Text(t.slots[i].label, style: const TextStyle(fontSize: 12)),
                ]),
              ),
            ),
        ]),
        const SizedBox(height: 30),
        if (building) ...[
          LinearProgressIndicator(value: progress, color: NurColors.pink),
          const SizedBox(height: 8),
          Center(child: Text(tr('tpl.building'))),
        ] else
          GradientButton(
            label: tr('tpl.use'),
            icon: Icons.auto_awesome,
            expand: true,
            height: 54,
            onPressed: picked.every((p) => p != null) ? _build : null,
          ),
      ]),
    );
  }
}
