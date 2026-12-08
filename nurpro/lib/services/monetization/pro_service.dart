// Pro subscription state + Google Play Billing / Apple In-App Purchase
// through the official in_app_purchase plugin.
//
// Create these products in Play Console / App Store Connect:
//   nurpro_pro_monthly   (auto-renewing subscription)
//   nurpro_pro_yearly    (auto-renewing subscription)
//   nurpro_pro_lifetime  (non-consumable)
//
// NOTE: for production, verify purchases on your server (purchase token /
// App Store receipt) before granting Pro; this client-side check is the
// minimal integration.
import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:hive_ce/hive.dart';
import 'package:in_app_purchase/in_app_purchase.dart';

import '../remote/remote_service.dart';

class ProService extends ChangeNotifier {
  ProService(this._box) {
    _isPro = _box.get('isPro', defaultValue: false) as bool;
    // Pro can also be granted from the admin panel.
    RemoteService.instance.addListener(notifyListeners);
  }

  static const monthly = 'nurpro_pro_monthly';
  static const yearly = 'nurpro_pro_yearly';
  static const lifetime = 'nurpro_pro_lifetime';
  static const ids = {monthly, yearly, lifetime};

  final Box _box;
  final _iap = InAppPurchase.instance;
  StreamSubscription<List<PurchaseDetails>>? _sub;

  bool _isPro = false;
  bool get isPro => _isPro || RemoteService.instance.proGranted;

  /// Free exports get a watermark unless the admin switched it off globally.
  bool get watermark => !isPro && RemoteService.instance.watermarkEnabled;

  /// Ads show for free users unless the admin switched them off globally.
  bool get showAds => !isPro && RemoteService.instance.adsEnabled;
  bool available = false;
  bool loading = false;
  String? lastError;
  final products = <String, ProductDetails>{};

  Future<void> init() async {
    try {
      available = await _iap.isAvailable();
      if (!available) return;
      _sub = _iap.purchaseStream.listen(_onPurchases, onError: (Object e) {
        lastError = '$e';
        notifyListeners();
      });
      final resp = await _iap.queryProductDetails(ids);
      for (final p in resp.productDetails) {
        products[p.id] = p;
      }
      notifyListeners();
    } catch (e) {
      available = false;
      debugPrint('IAP init failed: $e');
    }
  }

  Future<void> _onPurchases(List<PurchaseDetails> list) async {
    for (final p in list) {
      if (p.status == PurchaseStatus.purchased || p.status == PurchaseStatus.restored) {
        if (ids.contains(p.productID)) {
          if (p.status == PurchaseStatus.purchased) RemoteService.instance.logPurchase(p.productID);
          _setPro(true);
        }
      }
      if (p.status == PurchaseStatus.error) lastError = p.error?.message;
      if (p.pendingCompletePurchase) await _iap.completePurchase(p);
    }
    loading = false;
    notifyListeners();
  }

  void _setPro(bool v) {
    _isPro = v;
    _box.put('isPro', v);
    notifyListeners();
  }

  Future<bool> buy(String productId) async {
    final p = products[productId];
    if (!available || p == null) {
      lastError = 'store';
      notifyListeners();
      return false;
    }
    loading = true;
    notifyListeners();
    final param = PurchaseParam(productDetails: p);
    // Subscriptions and lifetime unlock are both non-consumable from the client's view.
    return _iap.buyNonConsumable(purchaseParam: param);
  }

  Future<void> restore() async {
    if (!available) return;
    loading = true;
    notifyListeners();
    await _iap.restorePurchases();
    Future<void>.delayed(const Duration(seconds: 8), () {
      loading = false;
      notifyListeners();
    });
  }

  /// Developer helper (debug builds only) to test Pro features without a store.
  void debugToggle() {
    if (kDebugMode) _setPro(!_isPro);
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }
}
