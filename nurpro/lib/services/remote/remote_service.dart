// Connection to the Nurpro admin panel (Firebase).
//
// Firestore layout (managed from admin/ web panel):
//   users/{uid}          one doc per install: createdAt, lastSeen, platform, locale,
//                        exports, storePro; proGranted (admin only)
//   content/{id}         remote music / sfx / stickers: type, title, category, url,
//                        duration, bpm, pro, active, order
//   templates/{id}       overrides for built-in templates: visible, trending, order
//   announcements/{id}   home banner: title{az,en,ru}, body{..}, link, active, startAt, endAt
//   config/app           adsEnabled, watermarkEnabled
//   stats/{yyyy-mm-dd}   activeUsers, newUsers, exports, proPurchases (counters)
//
// Everything is optional: with no Firebase config (or no network) the app keeps
// working with its built-in content.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

import '../../core/config/firebase_config.dart';
import '../../data/catalogs/audio_catalog.dart';

class RemoteSticker {
  RemoteSticker(this.id, this.title, this.url, this.category, this.pro);
  final String id, title, url, category;
  final bool pro;
}

class TemplateOverride {
  TemplateOverride({this.visible = true, this.trending = false, this.order = 100});
  final bool visible, trending;
  final int order;
}

class Announcement {
  Announcement(this.id, this.title, this.body, this.link);
  final String id;
  final Map<String, String> title, body;
  final String? link;

  String titleFor(String lang) => title[lang]?.isNotEmpty == true ? title[lang]! : (title['en'] ?? title.values.firstOrNull ?? '');
  String bodyFor(String lang) => body[lang]?.isNotEmpty == true ? body[lang]! : (body['en'] ?? body.values.firstOrNull ?? '');
}

class RemoteService extends ChangeNotifier {
  RemoteService._();
  static final instance = RemoteService._();

  bool enabled = false;
  String? uid;

  List<AudioAsset> music = [];
  List<AudioAsset> sfx = [];
  List<RemoteSticker> stickers = [];
  Map<String, TemplateOverride> templates = {};
  List<Announcement> announcements = [];
  bool adsEnabled = true;
  bool watermarkEnabled = true;
  bool proGranted = false;

  final _subs = <StreamSubscription<dynamic>>[];
  FirebaseFirestore get _db => FirebaseFirestore.instance;

  static String _day(DateTime d) =>
      '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  /// Connects in the background; never throws.
  Future<void> init({required String locale}) async {
    if (!FirebaseConfig.isConfigured) return;
    try {
      await Firebase.initializeApp(options: FirebaseConfig.options);
      final auth = FirebaseAuth.instance;
      final user = auth.currentUser ?? (await auth.signInAnonymously()).user;
      if (user == null) return;
      uid = user.uid;
      enabled = true;
      await _touchUser(locale);
      _listen();
    } catch (e) {
      debugPrint('Remote init failed: $e');
      enabled = false;
    }
  }

  Future<void> _touchUser(String locale) async {
    final ref = _db.collection('users').doc(uid);
    final today = _day(DateTime.now());
    final stats = _db.collection('stats').doc(today);
    final snap = await ref.get();
    final data = <String, dynamic>{
      'lastSeen': FieldValue.serverTimestamp(),
      'lastDay': today,
      'platform': Platform.isIOS ? 'ios' : 'android',
      'locale': locale,
    };
    if (!snap.exists) {
      await ref.set({...data, 'createdAt': FieldValue.serverTimestamp(), 'exports': 0, 'storePro': false});
      await stats.set({'newUsers': FieldValue.increment(1), 'activeUsers': FieldValue.increment(1)}, SetOptions(merge: true));
    } else {
      final wasToday = snap.data()?['lastDay'] == today;
      await ref.set(data, SetOptions(merge: true));
      if (!wasToday) await stats.set({'activeUsers': FieldValue.increment(1)}, SetOptions(merge: true));
    }
  }

  void _listen() {
    _subs.add(_db.collection('users').doc(uid).snapshots().listen((s) {
      proGranted = s.data()?['proGranted'] == true;
      notifyListeners();
    }, onError: _err));

    _subs.add(_db.collection('content').where('active', isEqualTo: true).snapshots().listen((q) {
      final m = <AudioAsset>[], x = <AudioAsset>[], st = <RemoteSticker>[];
      final docs = q.docs.toList()..sort((a, b) => ((a.data()['order'] ?? 100) as num).compareTo((b.data()['order'] ?? 100) as num));
      for (final d in docs) {
        final v = d.data();
        final url = v['url'] as String?;
        if (url == null || url.isEmpty) continue;
        final title = (v['title'] ?? 'Untitled') as String;
        final cat = (v['category'] ?? 'Nurpro') as String;
        final pro = v['pro'] == true;
        switch (v['type']) {
          case 'music':
            m.add(AudioAsset('r_${d.id}', title, url, cat, ((v['duration'] ?? 30) as num).toDouble(),
                bpm: ((v['bpm'] ?? 0) as num).toInt(), pro: pro, license: (v['license'] ?? 'Nurpro library') as String));
          case 'sfx':
            x.add(AudioAsset('r_${d.id}', title, url, cat, ((v['duration'] ?? 1) as num).toDouble(),
                pro: pro, license: (v['license'] ?? 'Nurpro library') as String));
          case 'sticker':
            st.add(RemoteSticker(d.id, title, url, cat, pro));
        }
      }
      music = m;
      sfx = x;
      stickers = st;
      notifyListeners();
    }, onError: _err));

    _subs.add(_db.collection('templates').snapshots().listen((q) {
      templates = {
        for (final d in q.docs)
          d.id: TemplateOverride(
            visible: d.data()['visible'] != false,
            trending: d.data()['trending'] == true,
            order: ((d.data()['order'] ?? 100) as num).toInt(),
          ),
      };
      notifyListeners();
    }, onError: _err));

    _subs.add(_db.collection('announcements').where('active', isEqualTo: true).snapshots().listen((q) {
      final now = DateTime.now();
      Map<String, String> loc(dynamic v) => v is Map ? v.map((k, e) => MapEntry('$k', '$e')) : <String, String>{};
      announcements = [
        for (final d in q.docs)
          if ((d.data()['startAt'] as Timestamp?)?.toDate().isAfter(now) != true &&
              (d.data()['endAt'] as Timestamp?)?.toDate().isBefore(now) != true)
            Announcement(d.id, loc(d.data()['title']), loc(d.data()['body']), d.data()['link'] as String?),
      ];
      notifyListeners();
    }, onError: _err));

    _subs.add(_db.collection('config').doc('app').snapshots().listen((s) {
      adsEnabled = s.data()?['adsEnabled'] != false;
      watermarkEnabled = s.data()?['watermarkEnabled'] != false;
      notifyListeners();
    }, onError: _err));
  }

  void _err(Object e) => debugPrint('Remote listen: $e');

  // ------------------------------------------------------------- events

  Future<void> logExport() async {
    if (!enabled) return;
    try {
      await _db.collection('users').doc(uid).set({'exports': FieldValue.increment(1)}, SetOptions(merge: true));
      await _db.collection('stats').doc(_day(DateTime.now())).set({'exports': FieldValue.increment(1)}, SetOptions(merge: true));
    } catch (e) {
      _err(e);
    }
  }

  Future<void> logPurchase(String productId) async {
    if (!enabled) return;
    try {
      await _db.collection('users').doc(uid).set({'storePro': true, 'storeProduct': productId}, SetOptions(merge: true));
      await _db.collection('stats').doc(_day(DateTime.now())).set({'proPurchases': FieldValue.increment(1)}, SetOptions(merge: true));
    } catch (e) {
      _err(e);
    }
  }

  // ------------------------------------------------------------ downloads

  /// Downloads a remote file once and returns its local path.
  Future<String> localFile(String url, {String ext = ''}) async {
    final dir = Directory('${(await getApplicationSupportDirectory()).path}/remote_cache');
    if (!dir.existsSync()) dir.createSync(recursive: true);
    final name = base64Url.encode(utf8.encode(url)).replaceAll('=', '');
    final short = name.length > 80 ? name.substring(name.length - 80) : name;
    final e = ext.isNotEmpty ? ext : _extOf(url);
    final file = File('${dir.path}/$short$e');
    if (file.existsSync() && file.lengthSync() > 0) return file.path;
    final client = HttpClient();
    try {
      final req = await client.getUrl(Uri.parse(url));
      final res = await req.close();
      if (res.statusCode != 200) throw HttpException('HTTP ${res.statusCode}');
      final tmp = File('${file.path}.part');
      await res.pipe(tmp.openWrite());
      await tmp.rename(file.path);
      return file.path;
    } finally {
      client.close();
    }
  }

  static String _extOf(String url) {
    final path = Uri.parse(url).path;
    final decoded = Uri.decodeComponent(path);
    final dot = decoded.lastIndexOf('.');
    if (dot < 0 || decoded.length - dot > 6) return '';
    return decoded.substring(dot);
  }
}
