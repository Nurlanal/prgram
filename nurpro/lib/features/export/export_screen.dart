// Export: resolution / fps with size estimate, background export with
// progress, then save to gallery or share to TikTok, Instagram, YouTube, WhatsApp.
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/project.dart';
import '../../data/repositories/project_repository.dart';
import '../../services/export/composition_builder.dart';
import '../../services/export/export_service.dart';
import '../../services/monetization/ads_service.dart';
import '../../services/monetization/pro_service.dart';
import '../../services/platform/share_service.dart';
import '../editor/panels/common.dart';
import '../pro/paywall_screen.dart';

class ExportScreen extends StatefulWidget {
  const ExportScreen({super.key, required this.project});
  final Project project;
  @override
  State<ExportScreen> createState() => _ExportScreenState();
}

class _ExportScreenState extends State<ExportScreen> {
  static const resolutions = [(480, '480p', false), (720, '720p', false), (1080, '1080p', false), (1440, '2K', true), (2160, '4K', true)];
  static const fpsList = [24, 25, 30, 50, 60];
  int res = 1080;
  int fps = 30;

  ExportService get svc => ExportService.instance;

  @override
  void initState() {
    super.initState();
    svc.reset();
  }

  String _size(int bytes) {
    final mb = bytes / (1024 * 1024);
    return mb >= 1024 ? '${(mb / 1024).toStringAsFixed(2)} GB' : '${mb.toStringAsFixed(1)} MB';
  }

  Future<void> _start(ProService pro) async {
    if (pro.showAds) await AdsService.instance.showInterstitial();
    final out = ProjectRepository.newFile(widget.project.id, 'mp4');
    final settings = ExportSettings(shortSide: res, fps: fps, watermark: pro.watermark, outPath: out);
    await svc.export(widget.project, settings);
  }

  @override
  Widget build(BuildContext context) {
    final pro = context.watch<ProService>();
    return Scaffold(
      appBar: AppBar(title: Text(tr('ex.title'))),
      body: ListenableBuilder(
        listenable: svc,
        builder: (context, _) {
          switch (svc.state) {
            case ExportState.preparing:
            case ExportState.running:
              return _progress();
            case ExportState.done:
              return _done();
            case ExportState.failed:
            case ExportState.cancelled:
            case ExportState.idle:
              return _settings(pro);
          }
        },
      ),
    );
  }

  Widget _settings(ProService pro) {
    final settings = ExportSettings(shortSide: res, fps: fps, watermark: pro.watermark, outPath: '');
    final (w, h) = widget.project.ratio.sizeFor(res);
    return ListView(padding: const EdgeInsets.all(20), children: [
      if (svc.state == ExportState.failed)
        Container(
          padding: const EdgeInsets.all(12),
          margin: const EdgeInsets.only(bottom: 16),
          decoration: BoxDecoration(color: Colors.red.withValues(alpha: .15), borderRadius: BorderRadius.circular(12)),
          child: Text('${tr('ex.failed')}\n${svc.error ?? ''}', maxLines: 6, overflow: TextOverflow.ellipsis),
        ),
      Text(tr('ex.resolution'), style: const TextStyle(fontWeight: FontWeight.w700)),
      const SizedBox(height: 10),
      Wrap(spacing: 8, runSpacing: 8, children: [
        for (final r in resolutions)
          ChoiceChip(
            label: Row(mainAxisSize: MainAxisSize.min, children: [
              Text(r.$2),
              if (r.$3) const Padding(padding: EdgeInsets.only(left: 4), child: ProBadge(small: true)),
            ]),
            selected: res == r.$1,
            onSelected: (_) {
              if (!proGate(context, r.$3)) return;
              setState(() => res = r.$1);
            },
          ),
      ]),
      const SizedBox(height: 22),
      Text(tr('ex.fps'), style: const TextStyle(fontWeight: FontWeight.w700)),
      const SizedBox(height: 10),
      Wrap(spacing: 8, children: [
        for (final f in fpsList)
          ChoiceChip(
            label: Row(mainAxisSize: MainAxisSize.min, children: [
              Text('$f'),
              if (f >= 50) const Padding(padding: EdgeInsets.only(left: 4), child: ProBadge(small: true)),
            ]),
            selected: fps == f,
            onSelected: (_) {
              if (!proGate(context, f >= 50)) return;
              setState(() => fps = f);
            },
          ),
      ]),
      const SizedBox(height: 24),
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: NurColors.surface, borderRadius: BorderRadius.circular(16)),
        child: Row(children: [
          const Icon(Icons.sd_storage, color: NurColors.pink),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(tr('ex.estimated'), style: const TextStyle(color: NurColors.textDim, fontSize: 12)),
              Text('≈ ${_size(settings.estimateBytes(widget.project.duration))}',
                  style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
              Text('${w}×$h · $fps fps · ${widget.project.duration.toStringAsFixed(1)}s · H.264/AAC',
                  style: const TextStyle(color: NurColors.textDim, fontSize: 12)),
            ]),
          ),
        ]),
      ),
      const SizedBox(height: 12),
      ListTile(
        contentPadding: EdgeInsets.zero,
        leading: const Icon(Icons.branding_watermark),
        title: Text(tr('ex.watermark')),
        subtitle: pro.watermark ? Text(tr('ex.removeWatermark'), style: const TextStyle(color: NurColors.pink, fontSize: 12)) : null,
        trailing: Switch(
          value: pro.watermark,
          onChanged: (_) {
            if (pro.watermark) {
              Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const PaywallScreen()));
            }
          },
        ),
      ),
      const SizedBox(height: 20),
      GradientButton(label: tr('ex.start'), icon: Icons.file_upload, expand: true, height: 54, onPressed: () => _start(pro)),
    ]);
  }

  Widget _progress() {
    final pct = (svc.progress * 100).floor();
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          SizedBox(
            width: 170,
            height: 170,
            child: Stack(fit: StackFit.expand, children: [
              CircularProgressIndicator(
                value: svc.state == ExportState.preparing ? null : svc.progress,
                strokeWidth: 10,
                color: NurColors.pink,
                backgroundColor: NurColors.surface3,
              ),
              Center(child: Text('$pct%', style: const TextStyle(fontSize: 38, fontWeight: FontWeight.w800))),
            ]),
          ),
          const SizedBox(height: 24),
          Text(tr('ex.exporting'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          Text(tr('ex.background'), textAlign: TextAlign.center, style: const TextStyle(color: NurColors.textDim)),
          const SizedBox(height: 24),
          TextButton(onPressed: svc.cancel, child: Text(tr('ex.cancelExport'))),
        ]),
      ),
    );
  }

  Widget _done() {
    final path = svc.outputPath!;
    Widget target(ShareTarget t, IconData icon, Color color) => Column(children: [
          InkWell(
            onTap: () => ShareService.shareTo(t, path),
            child: CircleAvatar(radius: 28, backgroundColor: color, child: Icon(icon, color: Colors.white)),
          ),
          const SizedBox(height: 6),
          Text(t.label, style: const TextStyle(fontSize: 12)),
        ]);
    return ListView(padding: const EdgeInsets.all(24), children: [
      const Icon(Icons.check_circle, size: 80, color: NurColors.pink),
      const SizedBox(height: 12),
      Center(child: Text(tr('ex.done'), style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800))),
      const SizedBox(height: 24),
      GradientButton(
        label: tr('ex.saveGallery'),
        icon: Icons.download,
        expand: true,
        onPressed: () async {
          final ok = await ShareService.saveToGallery(path);
          if (mounted) toast(context, ok ? tr('ex.saved') : tr('failed'));
        },
      ),
      const SizedBox(height: 28),
      Text(tr('ex.shareTo'), style: const TextStyle(fontWeight: FontWeight.w700)),
      const SizedBox(height: 16),
      Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: [
        target(ShareTarget.tiktok, Icons.music_note, Colors.black),
        target(ShareTarget.instagram, Icons.camera_alt, const Color(0xFFE1306C)),
        target(ShareTarget.youtube, Icons.play_arrow, const Color(0xFFFF0000)),
        target(ShareTarget.whatsapp, Icons.chat, const Color(0xFF25D366)),
        Column(children: [
          InkWell(
            onTap: () => ShareService.shareAny(path),
            child: const CircleAvatar(radius: 28, backgroundColor: NurColors.surface3, child: Icon(Icons.more_horiz, color: Colors.white)),
          ),
          const SizedBox(height: 6),
          Text(tr('ex.more'), style: const TextStyle(fontSize: 12)),
        ]),
      ]),
    ]);
  }
}
