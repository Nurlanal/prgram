// Settings: language (az / en / ru), Pro status, restore purchases, about.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/l10n/locale_controller.dart';
import '../../core/theme/app_theme.dart';
import '../../services/monetization/pro_service.dart';
import '../../services/remote/remote_service.dart';
import '../pro/paywall_screen.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final loc = context.watch<LocaleController>();
    final pro = context.watch<ProService>();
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
        ListTile(
          leading: const Icon(Icons.workspace_premium, color: NurColors.gold),
          title: Text(pro.isPro ? tr('home.youArePro') : tr('home.tryPro')),
          onTap: pro.isPro
              ? null
              : () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const PaywallScreen())),
        ),
        ListTile(leading: const Icon(Icons.restore), title: Text(tr('pro.restore')), onTap: pro.restore),
        // ID used by the admin panel (e.g. to grant Pro to this install).
        if (RemoteService.instance.uid != null)
          ListTile(
            leading: const Icon(Icons.badge_outlined),
            title: Text(tr('userId')),
            subtitle: Text(RemoteService.instance.uid!, style: const TextStyle(fontSize: 11, color: NurColors.textDim)),
            trailing: const Icon(Icons.copy, size: 18),
            onTap: () {
              Clipboard.setData(ClipboardData(text: RemoteService.instance.uid!));
              ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(tr('copied'))));
            },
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
