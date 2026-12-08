// Settings: language (az / en / ru) and about.
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/l10n/locale_controller.dart';
import '../../core/theme/app_theme.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final loc = context.watch<LocaleController>();
    return Scaffold(
      appBar: AppBar(title: Text(tr('settings'))),
      body: ListView(children: [
        ListTile(title: Text(tr('language'), style: const TextStyle(color: NurColors.textDim))),
        for (final code in AppStrings.supported)
          ListTile(
            title: Text(AppStrings.languageNames[code]!),
            trailing: loc.code == code ? const Icon(Icons.check, color: NurColors.pink) : null,
            onTap: () => loc.setLocale(code),
          ),
        const Divider(),
        const AboutListTile(
          icon: Icon(Icons.info_outline),
          applicationName: 'Nurpro',
          applicationVersion: '1.0.0',
          aboutBoxChildren: [
            Text('Video editing powered by FFmpeg (ffmpeg-kit, GPL build). '
                'Bundled music and sound effects are original, royalty-free Nurpro assets.'),
          ],
        ),
      ]),
    );
  }
}
