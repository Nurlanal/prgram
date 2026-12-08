// Home: new project (video / photo / collage) and recent projects.
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/project.dart';
import '../../data/repositories/project_repository.dart';
import '../../services/media/media_importer.dart';
import '../../services/media/thumbnail_cache.dart';
import '../../services/remote/remote_service.dart';
import '../editor/editor_screen.dart';
import '../editor/panels/common.dart';
import '../settings/settings_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  bool _importing = false;

  Future<void> _newProject(String type) async {
    final repo = context.read<ProjectRepository>();
    final paths = await MediaImporter.pick(type == 'video' ? PickKind.any : PickKind.photo);
    if (paths.isEmpty || !mounted) return;
    setState(() => _importing = true);
    try {
      final p = repo.create();
      final clips = <MediaClip>[];
      for (final path in paths) {
        final c = await MediaImporter.toClip(p.id, path);
        if (c != null) clips.add(c);
      }
      if (clips.isEmpty) {
        await repo.delete(p.id);
        return;
      }
      if (type == 'collage') {
        _buildCollage(p, clips);
      } else {
        if (type == 'photo') {
          for (var i = 0; i < clips.length - 1; i++) {
            clips[i].transition = TransitionSpec('fade', duration: .5);
          }
        }
        p.clips.addAll(clips);
        p.background = CanvasBackground(type: BackgroundType.blur);
      }
      final first = p.clips.isNotEmpty ? p.clips.first : clips.first;
      p.thumbnailPath =
          await ThumbnailCache.cover(first.path, first.isImage, '${ProjectRepository.dirFor(p.id).path}/cover.jpg');
      await repo.save(p);
      if (!mounted) return;
      await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => EditorScreen(project: p)));
    } finally {
      if (mounted) setState(() => _importing = false);
    }
  }

  /// Collage: first photo is the (blurred) base, all photos become a grid of PIP tiles.
  void _buildCollage(Project p, List<MediaClip> photos) {
    const d = 5.0;
    p.ratio = CanvasRatio.r1x1;
    p.background = CanvasBackground(type: BackgroundType.color, color: 0xFFF1F3F7);
    final base = MediaClip.fromJson(photos.first.toJson())
      ..id = newId()
      ..sourceDuration = d
      ..trimEnd = d
      ..mask = MaskData(shape: MaskShape.circle, size: 0.0001);
    p.clips.add(base);
    final n = photos.length;
    final cols = n <= 1 ? 1 : (n <= 4 ? 2 : 3);
    final rows = (n / cols).ceil();
    final cell = 1 / math.max(cols, rows);
    for (var i = 0; i < n; i++) {
      final c = photos[i]
        ..sourceDuration = d
        ..trimEnd = d
        ..mask = MaskData(shape: MaskShape.rectangle, size: 1.6, feather: 0);
      final col = i % cols, row = i ~/ cols;
      p.overlays.add(OverlayItem(
        id: newId(),
        kind: OverlayKind.pip,
        start: 0,
        duration: d,
        layer: i + 1,
        clip: c,
        base: Keyframe(
          x: (col + .5) / cols,
          y: (row + .5) / rows,
          scale: cell * .96 / 0.6,
        ),
        animIn: AnimSpec('zoom_in', duration: .4 + i * .15),
      ));
    }
  }

  Future<void> _rename(Project p) async {
    final ctrl = TextEditingController(text: p.name);
    final name = await showDialog<String>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(tr('rename')),
        content: TextField(controller: ctrl, autofocus: true, decoration: InputDecoration(hintText: tr('name'))),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: Text(tr('cancel'))),
          TextButton(onPressed: () => Navigator.pop(c, ctrl.text.trim()), child: Text(tr('save'))),
        ],
      ),
    );
    if (name != null && name.isNotEmpty && mounted) await context.read<ProjectRepository>().rename(p.id, name);
  }

  Future<void> _delete(Project p) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(tr('confirmDelete')),
        content: Text(p.name),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: Text(tr('cancel'))),
          TextButton(onPressed: () => Navigator.pop(c, true), child: Text(tr('delete'))),
        ],
      ),
    );
    if (ok == true && mounted) await context.read<ProjectRepository>().delete(p.id);
  }

  @override
  Widget build(BuildContext context) {
    final repo = context.watch<ProjectRepository>();
    context.watch<RemoteService>();
    final projects = repo.all();
    return Scaffold(
      body: DecoratedBox(
        decoration: const BoxDecoration(gradient: NurColors.backdrop),
        child: Stack(children: [
          SafeArea(
            child: CustomScrollView(slivers: [
              SliverToBoxAdapter(child: _header()),
              for (final a in RemoteService.instance.announcements) SliverToBoxAdapter(child: _announcement(a)),
              SliverToBoxAdapter(child: _newProjectCard()),
              SliverToBoxAdapter(child: _sectionTitle(tr('home.recent'), projects.length)),
              if (projects.isEmpty)
                SliverToBoxAdapter(child: _emptyState())
              else
                SliverPadding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  sliver: SliverGrid(
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 14,
                      crossAxisSpacing: 14,
                      childAspectRatio: .72,
                    ),
                    delegate: SliverChildBuilderDelegate((_, i) => _projectTile(projects[i]), childCount: projects.length),
                  ),
                ),
              const SliverToBoxAdapter(child: SizedBox(height: 32)),
            ]),
          ),
          if (_importing)
            Positioned.fill(
              child: ColoredBox(
                color: Colors.black26,
                child: Center(
                  child: Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(color: NurColors.surface, borderRadius: BorderRadius.circular(24)),
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      const CircularProgressIndicator(),
                      const SizedBox(height: 14),
                      Text(tr('home.importing'), style: const TextStyle(fontWeight: FontWeight.w600)),
                    ]),
                  ),
                ),
              ),
            ),
        ]),
      ),
    );
  }

  Widget _header() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 14, 16, 6),
      child: Row(children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(gradient: NurColors.gradient, borderRadius: BorderRadius.circular(14)),
          child: const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 28),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Nurpro', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, letterSpacing: -.5)),
            Text(tr('app.tagline'), style: const TextStyle(fontSize: 12, color: NurColors.textDim)),
          ]),
        ),
        _roundIcon(Icons.tune_rounded,
            () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const SettingsScreen()))),
      ]),
    );
  }

  Widget _roundIcon(IconData icon, VoidCallback onTap) => Material(
        color: NurColors.surface,
        shape: const CircleBorder(),
        elevation: 0,
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: Padding(padding: const EdgeInsets.all(11), child: Icon(icon, size: 22)),
        ),
      );

  /// Banner published from the admin panel.
  Widget _announcement(Announcement a) {
    final lang = AppStrings.current;
    final title = a.titleFor(lang), body = a.bodyFor(lang);
    final link = a.link;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
      child: Material(
        color: NurColors.surface,
        borderRadius: BorderRadius.circular(22),
        child: InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: link == null || link.isEmpty ? null : () => launchUrl(Uri.parse(link), mode: LaunchMode.externalApplication),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(children: [
              Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(color: NurColors.mint, borderRadius: BorderRadius.circular(14)),
                child: const Icon(Icons.campaign_rounded, color: NurColors.ink),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  if (title.isNotEmpty) Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
                  if (body.isNotEmpty) Text(body, style: const TextStyle(fontSize: 12, color: NurColors.textDim)),
                ]),
              ),
              if (link != null && link.isNotEmpty) const Icon(Icons.chevron_right, color: NurColors.textDim),
            ]),
          ),
        ),
      ),
    );
  }

  Widget _newProjectCard() {
    Widget option(IconData i, String label, String type, {bool primary = false}) => Expanded(
          child: Material(
            color: primary ? NurColors.ink : NurColors.surface2,
            borderRadius: BorderRadius.circular(22),
            child: InkWell(
              borderRadius: BorderRadius.circular(22),
              onTap: () => _newProject(type),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 18),
                child: Column(children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: primary ? Colors.white.withValues(alpha: .12) : NurColors.surface,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(i, color: primary ? Colors.white : NurColors.ink, size: 24),
                  ),
                  const SizedBox(height: 8),
                  Text(label,
                      style: TextStyle(
                          color: primary ? Colors.white : NurColors.text, fontWeight: FontWeight.w700, fontSize: 13)),
                ]),
              ),
            ),
          ),
        );
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 14, 16, 4),
      padding: const EdgeInsets.fromLTRB(16, 18, 16, 16),
      decoration: BoxDecoration(
        color: NurColors.surface,
        borderRadius: BorderRadius.circular(28),
        boxShadow: NurColors.softShadow,
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Text(tr('home.newProject'), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          const Spacer(),
          const Icon(Icons.auto_awesome_rounded, color: NurColors.purple, size: 20),
        ]),
        const SizedBox(height: 14),
        Row(children: [
          option(Icons.videocam_rounded, tr('home.video'), 'video', primary: true),
          const SizedBox(width: 10),
          option(Icons.photo_rounded, tr('home.photo'), 'photo'),
          const SizedBox(width: 10),
          option(Icons.grid_view_rounded, tr('home.collage'), 'collage'),
        ]),
      ]),
    );
  }

  Widget _sectionTitle(String t, int count) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 24, 20, 12),
        child: Row(children: [
          Text(t, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          const SizedBox(width: 8),
          if (count > 0) InkPill('$count', light: true, fontSize: 12),
        ]),
      );

  Widget _emptyState() => Container(
        margin: const EdgeInsets.symmetric(horizontal: 16),
        padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 24),
        decoration: BoxDecoration(color: NurColors.surface.withValues(alpha: .7), borderRadius: BorderRadius.circular(24)),
        child: Column(children: [
          const Icon(Icons.video_library_outlined, size: 40, color: NurColors.textDim),
          const SizedBox(height: 10),
          Text(tr('home.noProjects'), textAlign: TextAlign.center, style: const TextStyle(color: NurColors.textDim)),
        ]),
      );

  Widget _projectTile(Project p) {
    final thumb = p.thumbnailPath;
    return Material(
      color: NurColors.surface,
      borderRadius: BorderRadius.circular(24),
      child: InkWell(
        borderRadius: BorderRadius.circular(24),
        onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => EditorScreen(project: p))),
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(
              child: Stack(children: [
                Positioned.fill(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(18),
                    child: thumb != null && File(thumb).existsSync()
                        ? Image.file(File(thumb), fit: BoxFit.cover, cacheWidth: 400)
                        : Container(color: NurColors.surface2, child: const Icon(Icons.movie, color: NurColors.textDim)),
                  ),
                ),
                Positioned(
                  left: 8,
                  bottom: 8,
                  child: InkPill(fmtTime(p.duration).split('.').first, fontSize: 11),
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(6, 8, 0, 2),
              child: Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(p.name,
                        maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    Text('${tr('home.edited')} ${_ago(p.updatedAt)}',
                        style: const TextStyle(fontSize: 11, color: NurColors.textDim)),
                  ]),
                ),
                SizedBox(
                  width: 32,
                  height: 32,
                  child: PopupMenuButton<String>(
                    padding: EdgeInsets.zero,
                    icon: const Icon(Icons.more_horiz, size: 20),
                    onSelected: (v) async {
                      switch (v) {
                        case 'rename':
                          await _rename(p);
                        case 'duplicate':
                          await context.read<ProjectRepository>().duplicate(p.id);
                          if (mounted) toast(context, tr('success'));
                        case 'delete':
                          await _delete(p);
                      }
                    },
                    itemBuilder: (_) => [
                      PopupMenuItem(value: 'rename', child: Text(tr('rename'))),
                      PopupMenuItem(value: 'duplicate', child: Text(tr('duplicate'))),
                      PopupMenuItem(value: 'delete', child: Text(tr('delete'))),
                    ],
                  ),
                ),
              ]),
            ),
          ]),
        ),
      ),
    );
  }

  String _ago(DateTime d) {
    final diff = DateTime.now().difference(d);
    if (diff.inMinutes < 1) return '· now';
    if (diff.inHours < 1) return '· ${diff.inMinutes}m';
    if (diff.inDays < 1) return '· ${diff.inHours}h';
    return '· ${d.day}.${d.month.toString().padLeft(2, '0')}.${d.year}';
  }
}
