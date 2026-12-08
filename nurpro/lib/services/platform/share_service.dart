// Save to gallery and share to specific apps.
// Android: a native channel opens TikTok / Instagram / YouTube / WhatsApp
// directly (ACTION_SEND with the app's package); falls back to the system
// share sheet when the app isn't installed. iOS uses the share sheet.
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:gal/gal.dart';
import 'package:share_plus/share_plus.dart';

enum ShareTarget {
  tiktok('TikTok', 'com.zhiliaoapp.musically'),
  instagram('Instagram', 'com.instagram.android'),
  youtube('YouTube', 'com.google.android.youtube'),
  whatsapp('WhatsApp', 'com.whatsapp');

  const ShareTarget(this.label, this.androidPackage);
  final String label, androidPackage;
}

class ShareService {
  ShareService._();
  static const _ch = MethodChannel('nurpro/share');

  static Future<bool> saveToGallery(String path) async {
    try {
      if (!await Gal.hasPermission(toAlbum: true)) {
        if (!await Gal.requestPermission(toAlbum: true)) return false;
      }
      await Gal.putVideo(path, album: 'Nurpro');
      return true;
    } catch (_) {
      return false;
    }
  }

  static Future<void> shareTo(ShareTarget target, String path) async {
    if (Platform.isAndroid) {
      try {
        final ok = await _ch.invokeMethod<bool>('shareToPackage', {'path': path, 'package': target.androidPackage});
        if (ok == true) return;
      } catch (_) {}
    }
    await shareAny(path);
  }

  static Future<void> shareAny(String path) async {
    await SharePlus.instance.share(ShareParams(files: [XFile(path, mimeType: 'video/mp4')], text: '#Nurpro'));
  }
}
