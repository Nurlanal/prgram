// Local project storage. Projects are kept as JSON strings in a Hive box;
// generated media (processed clips, thumbnails, recordings) lives in
// <app documents>/projects/<id>/.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:hive_ce/hive.dart';
import 'package:path_provider/path_provider.dart';
import 'package:uuid/uuid.dart';

import '../models/project.dart';

const _uuid = Uuid();
String newId() => _uuid.v4().substring(0, 12);

class ProjectRepository extends ChangeNotifier {
  ProjectRepository(this._box);
  final Box<String> _box;

  static late Directory _root;

  /// Call once at startup.
  static Future<void> initDirs() async {
    final docs = await getApplicationDocumentsDirectory();
    _root = Directory('${docs.path}/projects');
    await _root.create(recursive: true);
  }

  static Directory dirFor(String projectId) {
    final d = Directory('${_root.path}/$projectId');
    if (!d.existsSync()) d.createSync(recursive: true);
    return d;
  }

  /// A fresh file path inside the project's folder.
  static String newFile(String projectId, String ext) => '${dirFor(projectId).path}/${newId()}.$ext';

  List<Project> all() {
    final list = <Project>[];
    for (final s in _box.values) {
      try {
        list.add(Project.fromJson(jsonDecode(s) as Map<String, dynamic>));
      } catch (e) {
        debugPrint('Skipping corrupt project: $e');
      }
    }
    list.sort((a, b) => b.updatedAt.compareTo(a.updatedAt));
    return list;
  }

  Project? get(String id) {
    final s = _box.get(id);
    return s == null ? null : Project.fromJson(jsonDecode(s) as Map<String, dynamic>);
  }

  Project create({String? name, CanvasRatio ratio = CanvasRatio.r9x16}) {
    final count = _box.length + 1;
    final p = Project(id: newId(), name: name ?? 'Nurpro $count', ratio: ratio);
    save(p, touch: false);
    return p;
  }

  Future<void> save(Project p, {bool touch = true}) async {
    if (touch) p.updatedAt = DateTime.now();
    await _box.put(p.id, jsonEncode(p.toJson()));
    notifyListeners();
  }

  Future<void> rename(String id, String name) async {
    final p = get(id);
    if (p == null) return;
    p.name = name;
    await save(p);
  }

  /// Copies the project record. Media files are shared (they are immutable once written).
  Future<Project?> duplicate(String id) async {
    final p = get(id);
    if (p == null) return null;
    final copy = Project.fromJson(p.toJson())
      ..id = newId()
      ..name = '${p.name} (2)'
      ..createdAt = DateTime.now();
    await save(copy);
    return copy;
  }

  Future<void> delete(String id) async {
    await _box.delete(id);
    final d = Directory('${_root.path}/$id');
    if (d.existsSync()) {
      // Only delete files that no other project references.
      final referenced = _box.values.join('\n');
      for (final f in d.listSync().whereType<File>()) {
        if (!referenced.contains(f.path)) {
          try {
            f.deleteSync();
          } catch (_) {}
        }
      }
    }
    notifyListeners();
  }
}
