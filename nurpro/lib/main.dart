// Nurpro — all-in-one video editor for short social videos.
//
// Architecture (clean, feature-first):
//   core/      theme + localization
//   data/      models, catalogs (filters, effects, music…), repository (Hive)
//   services/  FFmpeg, export, AI (captions, TTS, cutout, beats, tracking),
//              monetization (billing, ads), platform (share)
//   features/  home, editor (controller, preview, timeline, panels), export,
//              templates, tutorials, pro, settings
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:hive_ce_flutter/hive_flutter.dart';
import 'package:provider/provider.dart';

import 'core/l10n/app_strings.dart';
import 'core/l10n/locale_controller.dart';
import 'core/theme/app_theme.dart';
import 'data/repositories/project_repository.dart';
import 'features/home/home_screen.dart';
import 'services/export/export_service.dart';
import 'services/media/ffmpeg_service.dart';
import 'services/monetization/ads_service.dart';
import 'services/monetization/pro_service.dart';
import 'services/remote/remote_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    systemNavigationBarColor: NurColors.bg,
  ));

  // Each startup step is labelled so a failure screen can say exactly what broke.
  var step = 'storage';
  try {
    await Hive.initFlutter();
    final projectsBox = await Hive.openBox<String>('projects');
    final settingsBox = await Hive.openBox('settings');
    step = 'project folders';
    await ProjectRepository.initDirs();
    step = 'ffmpeg';
    try {
      await FfmpegService.instance.configure();
    } catch (e) {
      debugPrint('FFmpeg configure failed: $e'); // non-fatal: export tools report it later
    }
    step = 'export service';
    ExportService.initForegroundTask();

    step = 'ui';
    final pro = ProService(settingsBox);
    final locale = LocaleController(settingsBox);
    runApp(NurproApp(repo: ProjectRepository(projectsBox), pro: pro, locale: locale));

    // Non-blocking startup work; failures here must not take the app down.
    pro.init().catchError((Object e) => debugPrint('Billing init failed: $e'));
    // Admin panel connection (remote content, users, stats). No-op without Firebase config.
    RemoteService.instance.init(locale: locale.code);
    if (!pro.isPro) {
      AdsService.instance.init().catchError((Object e) => debugPrint('Ads init failed: $e'));
    }
  } catch (e, st) {
    runApp(StartupErrorApp(step: step, error: '$e\n\n$st'));
  }
}

/// Shown instead of a frozen splash screen if startup throws.
class StartupErrorApp extends StatelessWidget {
  const StartupErrorApp({super.key, required this.step, required this.error});
  final String step;
  final String error;

  @override
  Widget build(BuildContext context) {
    final text = 'Startup step: $step\n\n$error';
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: AppTheme.dark(),
      home: Scaffold(
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              const Text('Nurpro could not start', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              Expanded(child: SingleChildScrollView(child: SelectableText(text, style: const TextStyle(fontSize: 11)))),
              GradientButton(
                label: 'Copy',
                onPressed: () => Clipboard.setData(ClipboardData(text: text)),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

class NurproApp extends StatelessWidget {
  const NurproApp({super.key, required this.repo, required this.pro, required this.locale});
  final ProjectRepository repo;
  final ProService pro;
  final LocaleController locale;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: repo),
        ChangeNotifierProvider.value(value: pro),
        ChangeNotifierProvider.value(value: locale),
      ],
      child: Consumer<LocaleController>(
        builder: (_, loc, __) => MaterialApp(
          // Key forces a full rebuild so every tr() call picks up the new language.
          key: ValueKey(loc.code),
          title: 'Nurpro',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.dark(),
          locale: loc.locale,
          supportedLocales: AppStrings.supported.map(Locale.new),
          localizationsDelegates: const [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          home: const HomeScreen(),
        ),
      ),
    );
  }
}
