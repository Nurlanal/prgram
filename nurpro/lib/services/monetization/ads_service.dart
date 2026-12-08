// AdMob integration for the free tier (banner on Home, interstitial before export).
// The IDs below are Google's public TEST ids — replace them with your own
// ad unit ids (and the APPLICATION_ID in AndroidManifest / Info.plist).
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

class AdsService {
  AdsService._();
  static final instance = AdsService._();

  static String get bannerId =>
      Platform.isAndroid ? 'ca-app-pub-3940256099942544/6300978111' : 'ca-app-pub-3940256099942544/2934735716';
  static String get interstitialId =>
      Platform.isAndroid ? 'ca-app-pub-3940256099942544/1033173712' : 'ca-app-pub-3940256099942544/4411468910';

  bool _ready = false;
  InterstitialAd? _interstitial;

  Future<void> init() async {
    try {
      await MobileAds.instance.initialize();
      _ready = true;
      _loadInterstitial();
    } catch (e) {
      debugPrint('Ads init failed: $e');
    }
  }

  void _loadInterstitial() {
    if (!_ready) return;
    InterstitialAd.load(
      adUnitId: interstitialId,
      request: const AdRequest(),
      adLoadCallback: InterstitialAdLoadCallback(
        onAdLoaded: (ad) => _interstitial = ad,
        onAdFailedToLoad: (_) => _interstitial = null,
      ),
    );
  }

  /// Shows an interstitial if one is loaded; completes when it is closed.
  Future<void> showInterstitial() async {
    final ad = _interstitial;
    if (ad == null) return;
    _interstitial = null;
    final done = Future<void>.delayed(Duration.zero);
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (a) {
        a.dispose();
        _loadInterstitial();
      },
      onAdFailedToShowFullScreenContent: (a, _) {
        a.dispose();
        _loadInterstitial();
      },
    );
    await ad.show();
    return done;
  }
}

/// Banner widget; renders nothing for Pro users or if loading fails.
class NurBanner extends StatefulWidget {
  const NurBanner({super.key});
  @override
  State<NurBanner> createState() => _NurBannerState();
}

class _NurBannerState extends State<NurBanner> {
  BannerAd? _ad;
  bool _loaded = false;

  @override
  void initState() {
    super.initState();
    _ad = BannerAd(
      adUnitId: AdsService.bannerId,
      size: AdSize.banner,
      request: const AdRequest(),
      listener: BannerAdListener(
        onAdLoaded: (_) => setState(() => _loaded = true),
        onAdFailedToLoad: (ad, _) {
          ad.dispose();
          _ad = null;
        },
      ),
    )..load();
  }

  @override
  void dispose() {
    _ad?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!_loaded || _ad == null) return const SizedBox.shrink();
    return SizedBox(height: 50, child: AdWidget(ad: _ad!));
  }
}
