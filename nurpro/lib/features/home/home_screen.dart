// Home: new project (video / photo / collage), Pro banner, trending
// templates, tutorials and recent projects (rename / duplicate / delete).
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../data/catalogs/content_catalog.dart';
import '../../data/models/project.dart';
import '../../data/repositories/project_repository.dart';
import '../../services/media/media_importer.dart';
import '../../services/media/thumbnail_cache.dart';
import '../../services/monetization/ads_service.dart';
import '../../services/monetization/pro_service.dart';
import '../../services/remote/remote_service.dart';
import '../editor/editor_screen.dart';
import '../editor/panels/common.dart';
import '../pro/paywall_screen.dart';
import '../settings/settings_screen.dart';
import '../templates/template_screen.dart';
import '../tutorials/tutorial_screen.dart';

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
    p.background = CanvasBackground(type: BackgroundType.color, color: 0xFF15151F);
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
    final pro = context.watch<ProService>();
    final projects = repo.all();
    return Scaffold(
      body: Stack(children: [
        SafeArea(
          child: CustomScrollView(slivers: [
            SliverToBoxAdapter(child: _header(pro)),
            for (final a in RemoteService.instance.announcements) SliverToBoxAdapter(child: _announcement(a)),
            SliverToBoxAdapter(child: _newProjectCard()),
            if (!pro.isPro) SliverToBoxAdapter(child: _proBanner()),
            SliverToBoxAdapter(child: _sectionTitle(tr('home.templates'))),
            SliverToBoxAdapter(child: _templates()),
            SliverToBoxAdapter(child: _sectionTitle(tr('home.tutorials'))),
            SliverToBoxAdapter(child: _tutorials()),
            SliverToBoxAdapter(child: _sectionTitle(tr('home.recent'))),
            if (projects.isEmpty)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(tr('home.noProjects'), textAlign: TextAlign.center, style: const TextStyle(color: NurColors.textDim)),
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                sliver: SliverGrid(
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 3,
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    childAspectRatio: .62,
                  ),
                  delegate: SliverChildBuilderDelegate((_, i) => _projectTile(projects[i]), childCount: projects.length),
                ),
              ),
            const SliverToBoxAdapter(child: SizedBox(height: 80)),
          ]),
        ),
        if (pro.showAds) const Positioned(left: 0, right: 0, bottom: 0, child: SafeArea(child: Center(child: NurBanner()))),
        if (_importing)
          Positioned.fill(
            child: ColoredBox(
              color: Colors.black54,
              child: Center(
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  const CircularProgressIndicator(color: NurColors.pink),
                  const SizedBox(height: 12),
                  Text(tr('home.importing')),
                ]),
              ),
            ),
          ),
      ]),
    );
  }

  Widget _header(ProService pro) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 8, 4),
      child: Row(children: [
        Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(gradient: NurColors.gradient, borderRadius: BorderRadius.circular(11)),
          child: const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 28),
        ),
        const SizedBox(width: 10),
        Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const GradientText('Nurpro', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w900, letterSpacing: -.5)),
          Text(tr('app.tagline'), style: const TextStyle(fontSize: 11, color: NurColors.textDim)),
        ]),
        const Spacer(),
        if (pro.isPro) const ProBadge(),
        IconButton(
          icon: const Icon(Icons.settings_outlined),
          onPressed: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const SettingsScreen())),
        ),
      ]),
    );
  }

  Widget _newProjectCard() {
    Widget option(IconData i, String label, String type) => Expanded(
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () => _newProject(type),
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: 12),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: .15), borderRadius: BorderRadius.circular(14)),
              child: Column(children: [
                Icon(i, color: Colors.white),
                const SizedBox(height: 4),
                Text(label, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 12)),
              ]),
            ),
          ),
        );
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: NurColors.gradient,
        borderRadius: BorderRadius.circular(22),
        boxShadow: [BoxShadow(color: NurColors.pink.withValues(alpha: .35), blurRadius: 24, offset: const Offset(0, 8))],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(Icons.add_circle, color: Colors.white, size: 30),
          const SizedBox(width: 10),
          Text(tr('home.newProject'), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: Colors.white)),
        ]),
        const SizedBox(height: 14),
        Row(children: [
          option(Icons.videocam, tr('home.video'), 'video'),
          const SizedBox(width: 10),
          option(Icons.photo, tr('home.photo'), 'photo'),
          const SizedBox(width: 10),
          option(Icons.grid_view, tr('home.collage'), 'collage'),
        ]),
      ]),
    );
  }

  Widget _proBanner() {
    return GestureDetector(
      onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const PaywallScreen())),
      child: Container(
        margin: const EdgeInsets.fromLTRB(16, 8, 16, 0),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: NurColors.surface,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: NurColors.gold.withValues(alpha: .5)),
        ),
        child: Row(children: [
          const Icon(Icons.workspace_premium, color: NurColors.gold, size: 36),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(tr('home.proTitle'), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
              Text(tr('home.proSubtitle'), style: const TextStyle(color: NurColors.textDim, fontSize: 12)),
            ]),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFFFFD86B), Color(0xFFFF9F43)]),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(tr('home.tryPro'), style: const TextStyle(color: Colors.black, fontWeight: FontWeight.w800, fontSize: 12)),
          ),
        ]),
      ),
    );
  }

  Widget _sectionTitle(String t) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 22, 20, 10),
        child: Text(t, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
      );

  /// Banner published from the admin panel.
  Widget _announcement(Announcement a) {
    final lang = AppStrings.current;
    final title = a.titleFor(lang), body = a.bodyFor(lang);
    final link = a.link;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: link == null || link.isEmpty
            ? null
            : () => launchUrl(Uri.parse(link), mode: LaunchMode.externalApplication),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: NurColors.surface2,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: NurColors.purple.withValues(alpha: .6)),
          ),
          child: Row(children: [
            const Icon(Icons.campaign, color: NurColors.pink),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (title.isNotEmpty) Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
                if (body.isNotEmpty)
                  Text(body, style: const TextStyle(fontSize: 12, color: NurColors.textDim)),
              ]),
            ),
            if (link != null && link.isNotEmpty) const Icon(Icons.chevron_right, color: NurColors.textDim),
          ]),
        ),
      ),
    );
  }

  /// Built-in templates, filtered and ordered by the admin panel (trending first).
  List<TemplateDef> _visibleTemplates() {
    final o = RemoteService.instance.templates;
    final list = [
      for (final (i, t) in TemplateCatalog.all.indexed)
        if (o[t.id]?.visible ?? true) (t, i),
    ];
    list.sort((a, b) {
      final oa = o[a.$1.id], ob = o[b.$1.id];
      final ta = (oa?.trending ?? false) ? 0 : 1, tb = (ob?.trending ?? false) ? 0 : 1;
      if (ta != tb) return ta - tb;
      final c = (oa?.order ?? 100).compareTo(ob?.order ?? 100);
      return c != 0 ? c : a.$2.compareTo(b.$2);
    });
    return list.map((e) => e.$1).toList();
  }

  Widget _templates() {
    final templates = _visibleTemplates();
    final managed = RemoteService.instance.templates.isNotEmpty;
    return SizedBox(
      height: 190,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: templates.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (_, i) {
          final t = templates[i];
          final hot = !managed || (RemoteService.instance.templates[t.id]?.trending ?? false);
          return GestureDetector(
            onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => TemplateScreen(template: t))),
            child: Container(
              width: 130,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                    colors: t.gradient.map((c) => Color(c)).toList(), begin: Alignment.topCenter, end: Alignment.bottomCenter),
                borderRadius: BorderRadius.circular(16),
              ),
              padding: const EdgeInsets.all(10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  if (hot) const Icon(Icons.local_fire_department, color: Colors.orangeAccent, size: 16),
                  const Spacer(),
                  if (t.pro) const ProBadge(small: true),
                ]),
                Expanded(child: Center(child: Text(t.emoji, style: const TextStyle(fontSize: 46)))),
                Text(tr(t.titleKey), style: const TextStyle(fontWeight: FontWeight.w800, color: Colors.white)),
                Text('${t.slots.length} clips', style: const TextStyle(fontSize: 11, color: Colors.white70)),
              ]),
            ),
          );
        },
      ),
    );
  }

  Widget _tutorials() {
    return SizedBox(
      height: 110,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: Tutorial.all.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (_, i) {
          final t = Tutorial.all[i];
          return GestureDetector(
            onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => TutorialScreen(tutorial: t))),
            child: Container(
              width: 170,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: NurColors.surface, borderRadius: BorderRadius.circular(16)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Text(t.emoji, style: const TextStyle(fontSize: 26)),
                  const Spacer(),
                  const Icon(Icons.play_circle, color: NurColors.pink),
                ]),
                const Spacer(),
                Text(tr(t.titleKey), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text('${t.minutes} min', style: const TextStyle(fontSize: 11, color: NurColors.textDim)),
              ]),
            ),
          );
        },
      ),
    );
  }

  Widget _projectTile(Project p) {
    final thumb = p.thumbnailPath;
    return GestureDetector(
      onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => EditorScreen(project: p))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Expanded(
          child: Stack(children: [
            Positioned.fill(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: thumb != null && File(thumb).existsSync()
                    ? Image.file(File(thumb), fit: BoxFit.cover, cacheWidth: 300)
                    : Container(color: NurColors.surface2, child: const Icon(Icons.movie, color: NurColors.textDim)),
              ),
            ),
            Positioned(
              right: 0,
              top: 0,
              child: PopupMenuButton<String>(
                icon: const Icon(Icons.more_vert, color: Colors.white, shadows: [Shadow(blurRadius: 4)]),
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
            Positioned(
              left: 6,
              bottom: 6,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(6)),
                child: Text(fmtTime(p.duration).split('.').first, style: const TextStyle(fontSize: 10)),
              ),
            ),
          ]),
        ),
        const SizedBox(height: 6),
        Text(p.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        Text('${tr('home.edited')} ${_ago(p.updatedAt)}', style: const TextStyle(fontSize: 10, color: NurColors.textDim)),
      ]),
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
