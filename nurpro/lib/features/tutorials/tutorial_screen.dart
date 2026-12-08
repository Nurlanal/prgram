// Short how-to: plays a hosted video if configured, otherwise an animated
// step-by-step walkthrough.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../data/catalogs/content_catalog.dart';

class TutorialScreen extends StatefulWidget {
  const TutorialScreen({super.key, required this.tutorial});
  final Tutorial tutorial;
  @override
  State<TutorialScreen> createState() => _TutorialScreenState();
}

class _TutorialScreenState extends State<TutorialScreen> {
  int step = 0;
  Timer? _timer;
  VideoPlayerController? _video;

  @override
  void initState() {
    super.initState();
    final url = widget.tutorial.videoUrl;
    if (url != null) {
      _video = VideoPlayerController.networkUrl(Uri.parse(url))
        ..initialize().then((_) {
          if (mounted) setState(() {});
          _video!.play();
        });
    } else {
      _timer = Timer.periodic(const Duration(seconds: 3), (_) {
        setState(() => step = (step + 1) % widget.tutorial.steps.length);
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _video?.dispose();
    super.dispose();
  }

  String _text(List<String> s) => switch (AppStrings.current) { 'az' => s[0], 'ru' => s[2], _ => s[1] };

  @override
  Widget build(BuildContext context) {
    final t = widget.tutorial;
    return Scaffold(
      appBar: AppBar(title: Text(tr(t.titleKey))),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        AspectRatio(
          aspectRatio: 9 / 12,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: _video != null && _video!.value.isInitialized
                ? FittedBox(
                    fit: BoxFit.cover,
                    child: SizedBox(
                      width: _video!.value.size.width,
                      height: _video!.value.size.height,
                      child: VideoPlayer(_video!),
                    ),
                  )
                : Container(
                    decoration: const BoxDecoration(gradient: NurColors.gradient),
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 450),
                      transitionBuilder: (c, a) => FadeTransition(
                          opacity: a, child: SlideTransition(position: Tween(begin: const Offset(.2, 0), end: Offset.zero).animate(a), child: c)),
                      child: Padding(
                        key: ValueKey(step),
                        padding: const EdgeInsets.all(28),
                        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                          Text(t.emoji, style: const TextStyle(fontSize: 72)),
                          const SizedBox(height: 18),
                          Text('${tr('tut.step')} ${step + 1}/${t.steps.length}',
                              style: const TextStyle(color: Colors.white70, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 10),
                          Text(_text(t.steps[step]),
                              textAlign: TextAlign.center,
                              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: Colors.white)),
                        ]),
                      ),
                    ),
                  ),
          ),
        ),
        const SizedBox(height: 20),
        for (var i = 0; i < t.steps.length; i++)
          ListTile(
            onTap: () => setState(() => step = i),
            leading: CircleAvatar(
              backgroundColor: i == step ? NurColors.pink : NurColors.surface3,
              child: Text('${i + 1}', style: const TextStyle(color: Colors.white)),
            ),
            title: Text(_text(t.steps[i])),
          ),
      ]),
    );
  }
}
