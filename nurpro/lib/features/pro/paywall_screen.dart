// Pro paywall: monthly / yearly / lifetime via Google Play Billing / App Store.
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../services/monetization/pro_service.dart';

class PaywallScreen extends StatefulWidget {
  const PaywallScreen({super.key});
  @override
  State<PaywallScreen> createState() => _PaywallScreenState();
}

class _PaywallScreenState extends State<PaywallScreen> {
  String plan = ProService.yearly;

  @override
  Widget build(BuildContext context) {
    final pro = context.watch<ProService>();
    if (pro.isPro) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && Navigator.canPop(context)) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(tr('pro.thanks'))));
          Navigator.pop(context);
        }
      });
    }
    String price(String id, String fallback) => pro.products[id]?.price ?? fallback;
    final plans = [
      (ProService.monthly, tr('pro.monthly'), price(ProService.monthly, '\$4.99'), false),
      (ProService.yearly, tr('pro.yearly'), price(ProService.yearly, '\$29.99'), true),
      (ProService.lifetime, tr('pro.lifetime'), price(ProService.lifetime, '\$59.99'), false),
    ];
    return Scaffold(
      body: Stack(children: [
        Container(
          height: 320,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [NurColors.purple.withValues(alpha: .7), NurColors.pink.withValues(alpha: .4), NurColors.bg],
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
            ),
          ),
        ),
        SafeArea(
          child: ListView(padding: const EdgeInsets.all(20), children: [
            Align(
              alignment: Alignment.centerLeft,
              child: IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)),
            ),
            const Icon(Icons.workspace_premium, size: 72, color: NurColors.gold),
            const SizedBox(height: 8),
            Center(
              child: Text(tr('pro.title'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
            ),
            const SizedBox(height: 20),
            for (final f in ['pro.f1', 'pro.f2', 'pro.f3', 'pro.f4', 'pro.f5'])
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(children: [
                  const Icon(Icons.check_circle, color: NurColors.pink),
                  const SizedBox(width: 12),
                  Text(tr(f), style: const TextStyle(fontSize: 16)),
                ]),
              ),
            const SizedBox(height: 20),
            for (final p in plans)
              GestureDetector(
                onTap: () => setState(() => plan = p.$1),
                child: Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: NurColors.surface,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: plan == p.$1 ? NurColors.pink : Colors.white12, width: 2),
                  ),
                  child: Row(children: [
                    Icon(plan == p.$1 ? Icons.radio_button_checked : Icons.radio_button_off,
                        color: plan == p.$1 ? NurColors.pink : NurColors.textDim),
                    const SizedBox(width: 12),
                    Expanded(child: Text(p.$2, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                    if (p.$4)
                      Container(
                        margin: const EdgeInsets.only(right: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(gradient: NurColors.gradient, borderRadius: BorderRadius.circular(8)),
                        child: Text(tr('pro.bestValue'), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                      ),
                    Text(p.$3, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  ]),
                ),
              ),
            const SizedBox(height: 10),
            GradientButton(
              label: pro.loading ? '…' : tr('pro.continue'),
              height: 54,
              expand: true,
              onPressed: pro.loading
                  ? null
                  : () async {
                      final ok = await pro.buy(plan);
                      if (!ok && context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(tr('pro.storeUnavailable'))));
                      }
                    },
            ),
            TextButton(onPressed: pro.restore, child: Text(tr('pro.restore'))),
            if (kDebugMode)
              TextButton(onPressed: pro.debugToggle, child: const Text('DEBUG: toggle Pro (debug builds only)')),
            Text(tr('pro.terms'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: NurColors.textDim)),
          ]),
        ),
      ]),
    );
  }
}
