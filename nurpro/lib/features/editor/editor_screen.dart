// Editor screen: top bar, live preview, transport, timeline and a
// context-sensitive toolbar (changes with what is selected).
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/project.dart';
import '../../data/repositories/project_repository.dart';
import '../../services/media/media_importer.dart';
import '../export/export_screen.dart';
import 'editor_controller.dart';
import 'panels/ai_panels.dart';
import 'panels/audio_panels.dart';
import 'panels/clip_panels.dart';
import 'panels/common.dart';
import 'panels/overlay_panels.dart';
import 'playback.dart';
import 'preview/preview_canvas.dart';
import 'timeline/timeline_view.dart';

class EditorScreen extends StatefulWidget {
  const EditorScreen({super.key, required this.project});
  final Project project;

  @override
  State<EditorScreen> createState() => _EditorScreenState();
}

class _Tool {
  const _Tool(this.icon, this.label, this.onTap, {this.pro = false});
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool pro;
}

class _EditorScreenState extends State<EditorScreen> with SingleTickerProviderStateMixin {
  late final EditorController ed;
  late final PlaybackEngine engine;
  late final Ticker _ticker;

  @override
  void initState() {
    super.initState();
    ed = EditorController(widget.project, context.read<ProjectRepository>());
    engine = PlaybackEngine(ed);
    _ticker = createTicker((_) => engine.tick())..start();
    ed.addListener(_onEditorChanged);
  }

  double _lastSyncedTime = -1;
  void _onEditorChanged() {
    // Scrub sync when paused.
    if (!ed.playing && (ed.time - _lastSyncedTime).abs() > 0.001) {
      _lastSyncedTime = ed.time;
      engine.sync();
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    ed.removeListener(_onEditorChanged);
    engine.dispose();
    ed.dispose();
    super.dispose();
  }

  // ------------------------------------------------------------- actions

  Future<void> _addClips({bool pip = false}) async {
    engine.pause();
    final paths = await MediaImporter.pick(PickKind.any);
    await ed.addMedia(paths, asPip: pip);
  }

  Future<void> _export() async {
    engine.pause();
    await ed.saveIfDirty();
    if (!mounted) return;
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => ExportScreen(project: ed.project)));
  }

  void _reorder() {
    engine.pause();
    showToolSheet<void>(context, editor: ed, title: tr('ed.reorder'), heightFactor: .32, builder: (ctx) {
      return Column(children: [
        Text(tr('ed.reorderHint'), style: const TextStyle(color: NurColors.textDim, fontSize: 12)),
        const SizedBox(height: 10),
        SizedBox(
          height: 90,
          child: ReorderableListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            onReorder: ed.reorder,
            children: [
              for (final (i, c) in ed.project.clips.indexed)
                Container(
                  key: ValueKey(c.id),
                  width: 70,
                  margin: const EdgeInsets.only(right: 8),
                  decoration: BoxDecoration(color: NurColors.surface3, borderRadius: BorderRadius.circular(10)),
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Icon(c.isImage ? Icons.image : Icons.movie, color: Colors.white),
                    Text('${i + 1}', style: const TextStyle(fontWeight: FontWeight.w700)),
                    Text('${c.duration.toStringAsFixed(1)}s', style: const TextStyle(fontSize: 10, color: NurColors.textDim)),
                  ]),
                ),
            ],
          ),
        ),
      ]);
    });
  }

  void _startRegion(String mode) {
    engine.pause();
    setState(() => ed.regionMode = mode);
    ed.refresh();
    toast(context, mode == 'track' ? tr('ed.trackHint') : tr('ed.removeObjectHint'));
  }

  Future<void> _onRegion(NBox box) async {
    final mode = ed.regionMode;
    ed.regionMode = null;
    ed.refresh();
    bool ok = false;
    if (mode == 'track') {
      final o = ed.selectedOverlay;
      if (o != null) ok = await ed.track(o, box);
    } else if (mode == 'remove') {
      // Map canvas box → clip frame (clip is fitted & centered in the canvas).
      final c = ed.targetClip;
      if (c != null) {
        final r = ed.project.ratio;
        final dw = c.width.toDouble(), dh = c.height.toDouble();
        final s = [r.w * 1000 / dw, r.h * 1000 / dh].reduce((a, b) => a < b ? a : b);
        final fx = dw * s / (r.w * 1000), fy = dh * s / (r.h * 1000);
        double cx(double v) => ((v - (1 - fx) / 2) / fx).clamp(0.0, 1.0);
        double cy(double v) => ((v - (1 - fy) / 2) / fy).clamp(0.0, 1.0);
        final x0 = cx(box.left), y0 = cy(box.top), x1 = cx(box.left + box.width), y1 = cy(box.top + box.height);
        ok = await ed.removeObject(NRect(x0, y0, x1 - x0, y1 - y0));
      }
    }
    if (mounted) toast(context, ok ? tr('success') : tr('failed'));
  }

  void _fullscreen() {
    Navigator.of(context).push(PageRouteBuilder<void>(
      opaque: true,
      pageBuilder: (_, __, ___) => _FullscreenPreview(editor: ed, engine: engine),
    ));
  }

  Future<bool> _confirmDelete() async {
    return await showDialog<bool>(
          context: context,
          builder: (c) => AlertDialog(
            title: Text(tr('confirmDelete')),
            actions: [
              TextButton(onPressed: () => Navigator.pop(c, false), child: Text(tr('cancel'))),
              TextButton(onPressed: () => Navigator.pop(c, true), child: Text(tr('delete'))),
            ],
          ),
        ) ??
        false;
  }

  Future<void> _process(Future<bool> Function() job) async {
    engine.pause();
    final ok = await job();
    if (mounted) toast(context, ok ? tr('success') : tr('failed'));
  }

  void _split() {
    engine.pause();
    if (!ed.split()) toast(context, tr('ed.splitHint'));
  }

  // --------------------------------------------------------------- tools

  List<_Tool> _tools() {
    final c = ed.selectedClip;
    final o = ed.selectedOverlay;
    final a = ed.selectedAudio;
    final e = ed.selectedEffect;
    final common = [
      _Tool(Icons.content_cut, tr('ed.split'), _split),
      _Tool(Icons.copy, tr('duplicate'), ed.duplicateSelected),
      _Tool(Icons.delete_outline, tr('delete'), () async {
        if (await _confirmDelete()) ed.deleteSelected();
      }),
    ];
    List<_Tool> clipTools(MediaClip m, {bool pip = false}) => [
          if (!m.isImage) _Tool(Icons.speed, tr('ed.speed'), () => openSpeed(context, ed)),
          if (!m.isImage) _Tool(Icons.volume_up, tr('ed.volume'), () => openVolume(context, ed)),
          if (!pip) _Tool(Icons.animation, tr('ed.animation'), () => openAnimation(context, ed)),
          _Tool(Icons.filter_vintage, tr('ed.filters'), () => openFilters(context, ed)),
          _Tool(Icons.tune, tr('ed.adjust'), () => openAdjust(context, ed)),
          _Tool(Icons.palette, tr('ed.hsl'), () => openHsl(context, ed), pro: true),
          _Tool(Icons.vignette, tr('ed.mask'), () => openMask(context, ed)),
          if (pip) _Tool(Icons.colorize, tr('ed.chroma'), () => openChroma(context, ed)),
          _Tool(Icons.crop, tr('ed.crop'), () => openCrop(context, ed)),
          _Tool(Icons.rotate_90_degrees_cw, tr('ed.rotate'), () => ed.edit(() => m.rotation = (m.rotation + 90) % 360)),
          _Tool(Icons.flip, tr('ed.flipH'), () => ed.edit(() => m.flipH = !m.flipH)),
          _Tool(Icons.flip_camera_android, tr('ed.flipV'), () => ed.edit(() => m.flipV = !m.flipV)),
          if (!m.isImage) _Tool(Icons.fast_rewind, tr('ed.reverse'), () => _process(ed.reverse)),
          if (!m.isImage && !pip) _Tool(Icons.ac_unit, tr('ed.freeze'), () => _process(ed.freeze)),
          if (!m.isImage) _Tool(Icons.video_stable, tr('ed.stabilize'), () => _process(ed.stabilize), pro: true),
          if (!m.isImage) _Tool(Icons.slow_motion_video, tr('ed.slowmo'), () => _process(ed.smoothSlowmo), pro: true),
          if (!m.isImage) _Tool(Icons.hd, tr('ed.enhance'), () => _process(ed.enhance), pro: true),
          if (!m.isImage) _Tool(Icons.auto_fix_high, tr('ed.removeObject'), () => _startRegion('remove'), pro: true),
          if (m.isImage) _Tool(Icons.person_remove, tr('ed.cutout'), () => _process(ed.cutout), pro: true),
          if (!m.isImage && m.hasAudio && !pip) _Tool(Icons.call_split, tr('ed.extractAudio'), () => _process(ed.extractAudio)),
        ];

    if (c != null) return [...common.take(1), ...clipTools(c), ...common.skip(1)];
    if (o != null) {
      switch (o.kind) {
        case OverlayKind.text:
          return [
            _Tool(Icons.edit, tr('ed.edit'), () => openTextEditor(context, ed, existing: o)),
            _Tool(Icons.format_size, tr('ed.size'), () => openOverlaySize(context, ed)),
            _Tool(Icons.animation, tr('ed.animation'), () => openAnimation(context, ed)),
            _Tool(Icons.opacity, tr('ed.opacity'), () => openOpacity(context, ed)),
            _Tool(Icons.track_changes, tr('ed.track'), () => _startRegion('track'), pro: true),
            ...common,
          ];
        case OverlayKind.sticker:
        case OverlayKind.doodle:
          return [
            _Tool(Icons.photo_size_select_large, tr('ed.size'), () => openOverlaySize(context, ed)),
            _Tool(Icons.animation, tr('ed.animation'), () => openAnimation(context, ed)),
            _Tool(Icons.opacity, tr('ed.opacity'), () => openOpacity(context, ed)),
            _Tool(Icons.track_changes, tr('ed.track'), () => _startRegion('track'), pro: true),
            if (o.imagePath != null && !o.isGif && o.kind == OverlayKind.sticker)
              _Tool(Icons.person_remove, tr('ed.cutout'), () => _process(ed.cutout), pro: true),
            ...common,
          ];
        case OverlayKind.pip:
          return [
            _Tool(Icons.photo_size_select_large, tr('ed.size'), () => openOverlaySize(context, ed)),
            _Tool(Icons.animation, tr('ed.animation'), () => openAnimation(context, ed)),
            _Tool(Icons.opacity, tr('ed.opacity'), () => openOpacity(context, ed)),
            ...clipTools(o.clip!, pip: true),
            ...common,
          ];
      }
    }
    if (a != null) {
      return [
        _Tool(Icons.volume_up, tr('ed.volume'), () => openVolume(context, ed)),
        _Tool(Icons.multitrack_audio, tr('ed.beats'), () async {
          final n = await ed.autoBeat();
          if (mounted) toast(context, '$n ${tr('ed.beatsFound')}');
        }),
        ...common,
      ];
    }
    if (e != null) {
      return [_Tool(Icons.auto_awesome, tr('ed.effects'), () => openEffects(context, ed)), ...common];
    }
    return [
      _Tool(Icons.content_cut, tr('ed.split'), _split),
      _Tool(Icons.movie_edit, tr('ed.edit'), () {
        final i = ed.project.clipIndexAt(ed.time);
        if (i >= 0) ed.select(Selection(SelKind.clip, ed.project.clips[i].id));
      }),
      _Tool(Icons.music_note, tr('ed.audio'), () => openAudioMenu(context, ed)),
      _Tool(Icons.title, tr('ed.text'), () => openTextEditor(context, ed)),
      _Tool(Icons.emoji_emotions, tr('ed.stickers'), () => openStickers(context, ed)),
      _Tool(Icons.picture_in_picture, tr('ed.pip'), () => _addClips(pip: true)),
      _Tool(Icons.auto_awesome, tr('ed.effects'), () => openEffects(context, ed)),
      _Tool(Icons.psychology, tr('ed.ai'), () => openAiTools(context, ed, startRegion: _startRegion)),
      _Tool(Icons.closed_caption, tr('ed.captions'), () => openCaptions(context, ed)),
      _Tool(Icons.aspect_ratio, tr('ed.ratio'), () => openRatio(context, ed)),
      _Tool(Icons.wallpaper, tr('ed.background'), () => openBackground(context, ed)),
      _Tool(Icons.brush, tr('ed.paint'), () => openPaint(context, ed)),
      _Tool(Icons.video_label, tr('ed.introOutro'), () => openIntroOutro(context, ed)),
      _Tool(Icons.volume_up, tr('ed.volume'), () => openVolume(context, ed)),
    ];
  }

  // -------------------------------------------------------------- layout

  @override
  Widget build(BuildContext context) {
    return PopScope(
      onPopInvokedWithResult: (_, __) => ed.saveIfDirty(),
      child: Scaffold(
        backgroundColor: NurColors.mint,
        body: DecoratedBox(
          decoration: const BoxDecoration(gradient: NurColors.backdrop),
          child: SafeArea(
            bottom: false,
            child: ListenableBuilder(
              listenable: Listenable.merge([ed, engine]),
              builder: (context, _) => Stack(children: [
                Column(children: [
                  _topBar(),
                  Expanded(
                    flex: 11,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(14, 4, 14, 0),
                      child: ed.project.clips.isEmpty && ed.project.overlays.isEmpty
                          ? Center(
                              child: GradientButton(label: tr('ed.addClip'), icon: Icons.add, onPressed: _addClips))
                          : ClipRRect(
                              borderRadius: BorderRadius.circular(24),
                              child: ColoredBox(
                                color: NurColors.preview,
                                child: RepaintBoundary(child: PreviewCanvas(
                                  editor: ed,
                                  engine: engine,
                                  onEditText: (o) => openTextEditor(context, ed, existing: o),
                                  onRegionSelected: _onRegion,
                                )),
                              ),
                            ),
                    ),
                  ),
                  _transport(),
                  Expanded(
                    flex: 7,
                    child: Container(
                      margin: const EdgeInsets.fromLTRB(10, 0, 10, 10),
                      decoration: BoxDecoration(
                        color: NurColors.surface,
                        borderRadius: BorderRadius.circular(26),
                        boxShadow: NurColors.softShadow,
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: Column(children: [
                        _timelineHeader(),
                        Expanded(
                          child: RepaintBoundary(child: TimelineView(
                            editor: ed,
                            engine: engine,
                            onAddClip: _addClips,
                            onTransition: (i) => openTransition(context, ed, i),
                            onReorder: _reorder,
                          )),
                        ),
                      ]),
                    ),
                  ),
                  _toolbar(),
                ]),
                if (ed.busy != null) _busyOverlay(),
              ]),
            ),
          ),
        ),
      ),
    );
  }

  Widget _circleBtn(IconData icon, VoidCallback? onTap, {Color? bg, Color? fg, double size = 40, double iconSize = 22}) =>
      SizedBox(
        width: size,
        height: size,
        child: Material(
          color: bg ?? NurColors.surface,
          shape: const CircleBorder(),
          child: InkWell(
            customBorder: const CircleBorder(),
            onTap: onTap,
            child: Icon(icon,
                size: iconSize, color: onTap == null ? NurColors.textDim.withValues(alpha: .5) : (fg ?? NurColors.ink)),
          ),
        ),
      );

  Widget _topBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      child: Row(children: [
        _circleBtn(Icons.chevron_left_rounded, () async {
          await ed.saveIfDirty();
          if (mounted) Navigator.pop(context);
        }, iconSize: 28),
        const SizedBox(width: 10),
        Expanded(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(ed.project.name,
                maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
            if (ed.lastSaved != null)
              Text(tr('ed.autosaved'), style: const TextStyle(fontSize: 10, color: NurColors.textDim)),
          ]),
        ),
        InkPill(ed.project.ratio.label,
            trailing: Icons.keyboard_arrow_down_rounded, onTap: () => openRatio(context, ed)),
        const SizedBox(width: 8),
        InkPill(tr('ed.export'), icon: Icons.ios_share_rounded, onTap: _export),
      ]),
    );
  }

  Widget _timelineHeader() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 8, 2),
      child: Row(children: [
        Text(tr('ed.timeline'), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
        const SizedBox(width: 10),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(color: NurColors.surface2, borderRadius: BorderRadius.circular(20)),
          child: Text('${fmtTime(ed.time)} / ${fmtTime(ed.duration)}',
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, fontFeatures: [FontFeature.tabularFigures()])),
        ),
        const Spacer(),
        IconButton(
            visualDensity: VisualDensity.compact,
            tooltip: tr('ed.undo'),
            icon: const Icon(Icons.undo_rounded, size: 20),
            onPressed: ed.canUndo ? ed.undo : null),
        IconButton(
            visualDensity: VisualDensity.compact,
            tooltip: tr('ed.redo'),
            icon: const Icon(Icons.redo_rounded, size: 20),
            onPressed: ed.canRedo ? ed.redo : null),
      ]),
    );
  }

  Widget _transport() {
    final o = ed.selectedOverlay;
    void jump(double d) {
      engine.pause();
      ed.seek((ed.time + d).clamp(0, ed.duration));
      engine.sync();
    }

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Center(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5),
          decoration: BoxDecoration(
            color: NurColors.surface,
            borderRadius: BorderRadius.circular(40),
            boxShadow: NurColors.softShadow,
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            _circleBtn(
              o != null && ed.hasKeyframeNow(o) ? Icons.diamond : Icons.diamond_outlined,
              o == null ? null : () => ed.toggleKeyframe(o),
              bg: Colors.transparent,
              fg: o != null && o.keyframes.isNotEmpty ? NurColors.gold : NurColors.ink,
              iconSize: 18,
            ),
            const SizedBox(width: 4),
            _circleBtn(Icons.replay_5_rounded, () => jump(-5), bg: Colors.transparent),
            const SizedBox(width: 6),
            _circleBtn(ed.playing ? Icons.pause_rounded : Icons.play_arrow_rounded, engine.toggle,
                bg: NurColors.ink, fg: Colors.white, size: 46, iconSize: 28),
            const SizedBox(width: 6),
            _circleBtn(Icons.forward_5_rounded, () => jump(5), bg: Colors.transparent),
            const SizedBox(width: 4),
            _circleBtn(Icons.fullscreen_rounded, _fullscreen, bg: Colors.transparent),
          ]),
        ),
      ),
    );
  }

  Widget _toolbar() {
    final tools = _tools();
    final bottom = MediaQuery.paddingOf(context).bottom;
    return Container(
      height: 76 + bottom,
      padding: EdgeInsets.only(bottom: bottom),
      decoration: BoxDecoration(
        color: NurColors.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
        boxShadow: NurColors.softShadow,
      ),
      child: Row(children: [
        if (!ed.selection.isNone)
          Padding(
            padding: const EdgeInsets.only(left: 8),
            child: _circleBtn(Icons.keyboard_arrow_down_rounded, () => ed.select(Selection.none), bg: NurColors.surface2),
          ),
        Expanded(
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 6),
            itemCount: tools.length,
            itemBuilder: (_, i) {
              final t = tools[i];
              return InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () {
                  HapticFeedback.selectionClick();
                  engine.pause();
                  t.onTap();
                },
                child: SizedBox(
                  width: 68,
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Icon(t.icon, color: NurColors.ink, size: 24),
                    const SizedBox(height: 6),
                    Text(t.label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 10.5, color: NurColors.textDim, fontWeight: FontWeight.w600)),
                  ]),
                ),
              );
            },
          ),
        ),
      ]),
    );
  }

  Widget _busyOverlay() {
    return Positioned.fill(
      child: ColoredBox(
        color: Colors.black54,
        child: Center(
          child: Container(
            width: 240,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(color: NurColors.surface, borderRadius: BorderRadius.circular(24)),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              SizedBox(
                width: 54,
                height: 54,
                child: CircularProgressIndicator(value: ed.busyProgress, strokeWidth: 5, color: NurColors.purple),
              ),
              const SizedBox(height: 14),
              Text(ed.busy!, textAlign: TextAlign.center),
              if (ed.busyProgress != null)
                Text('${(ed.busyProgress! * 100).round()}%', style: const TextStyle(color: NurColors.textDim)),
            ]),
          ),
        ),
      ),
    );
  }
}

class _FullscreenPreview extends StatelessWidget {
  const _FullscreenPreview({required this.editor, required this.engine});
  final EditorController editor;
  final PlaybackEngine engine;
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: SafeArea(
        child: ListenableBuilder(
          listenable: Listenable.merge([editor, engine]),
          builder: (context, _) => Stack(children: [
            GestureDetector(
              onTap: engine.toggle,
              child: PreviewCanvas(editor: editor, engine: engine, interactive: false),
            ),
            Positioned(
              top: 8,
              left: 8,
              child: IconButton(color: Colors.white, icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)),
            ),
            Positioned(
              left: 16,
              right: 16,
              bottom: 16,
              child: Row(children: [
                IconButton(
                  color: Colors.white,
                  icon: Icon(editor.playing ? Icons.pause : Icons.play_arrow),
                  onPressed: engine.toggle,
                ),
                Expanded(
                  child: Slider(
                    value: editor.time.clamp(0, editor.duration <= 0 ? 1 : editor.duration),
                    max: editor.duration <= 0 ? 1 : editor.duration,
                    onChanged: (v) {
                      engine.pause();
                      editor.seek(v);
                      engine.sync();
                    },
                  ),
                ),
                Text(fmtTime(editor.time), style: const TextStyle(fontSize: 12, color: Colors.white)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}
