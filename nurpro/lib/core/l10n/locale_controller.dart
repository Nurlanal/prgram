// Holds the selected UI language (az / en / ru) and persists it.
import 'package:flutter/material.dart';
import 'package:hive_ce/hive.dart';

import 'app_strings.dart';

class LocaleController extends ChangeNotifier {
  LocaleController(this._box) {
    final saved = _box.get('locale') as String?;
    if (saved != null && AppStrings.supported.contains(saved)) {
      _code = saved;
    } else {
      // First launch: follow the device language when we support it.
      final device = WidgetsBinding.instance.platformDispatcher.locale.languageCode;
      _code = AppStrings.supported.contains(device) ? device : 'en';
    }
    AppStrings.current = _code;
  }

  final Box _box;
  late String _code;

  String get code => _code;
  Locale get locale => Locale(_code);

  void setLocale(String code) {
    if (!AppStrings.supported.contains(code) || code == _code) return;
    _code = code;
    AppStrings.current = code;
    _box.put('locale', code);
    notifyListeners();
  }
}
