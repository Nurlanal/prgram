// Picks media from the device and turns it into timeline objects.
import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:image_picker/image_picker.dart';

import '../../data/models/project.dart';
import '../../data/repositories/project_repository.dart';
import 'ffmpeg_service.dart';

enum PickKind { video, photo, any }

class MediaImporter {
  MediaImporter._();
  static final _picker = ImagePicker();

  static bool _isImage(String path) {
    final p = path.toLowerCase();
    return p.endsWith('.jpg') ||
        p.endsWith('.jpeg') ||
        p.endsWith('.png') ||
        p.endsWith('.webp') ||
        p.endsWith('.heic') ||
        p.endsWith('.gif') ||
        p.endsWith('.bmp');
  }

  /// Opens the gallery picker. Returns local file paths.
  static Future<List<String>> pick(PickKind kind, {bool multiple = true}) async {
    try {
      switch (kind) {
        case PickKind.photo:
          if (multiple) return (await _picker.pickMultiImage()).map((e) => e.path).toList();
          final x = await _picker.pickImage(source: ImageSource.gallery);
          return x == null ? [] : [x.path];
        case PickKind.video:
          if (multiple) {
            final list = await _picker.pickMultipleMedia();
            return list.map((e) => e.path).where((p) => !_isImage(p)).toList();
          }
          final x = await _picker.pickVideo(source: ImageSource.gallery);
          return x == null ? [] : [x.path];
        case PickKind.any:
          if (multiple) return (await _picker.pickMultipleMedia()).map((e) => e.path).toList();
          final x = await _picker.pickMedia();
          return x == null ? [] : [x.path];
      }
    } catch (_) {
      return [];
    }
  }

  static Future<List<String>> pickAudio() async {
    final r = await FilePicker.pickFiles(type: FileType.audio);
    return r.map((f) => f.path).whereType<String>().toList();
  }

  /// Copies a picked file into the project folder (picker caches can be purged).
  static Future<String> _persist(String projectId, String path) async {
    final ext = path.split('.').last.toLowerCase();
    final dest = ProjectRepository.newFile(projectId, ext.length > 5 ? 'bin' : ext);
    await File(path).copy(dest);
    return dest;
  }

  static Future<MediaClip?> toClip(String projectId, String path, {double imageDuration = 3}) async {
    final local = await _persist(projectId, path);
    final ff = FfmpegService.instance;
    final info = await ff.probe(local);
    final image = _isImage(local) || (info.duration < 0.05 && !info.hasAudio);
    if (!info.hasVideo && !image) return null;
    final dur = image ? imageDuration : (info.duration > 0 ? info.duration : 1.0);
    return MediaClip(
      id: newId(),
      path: local,
      originalPath: local,
      kind: image ? MediaKind.image : MediaKind.video,
      sourceDuration: dur,
      width: info.width,
      height: info.height,
      hasAudio: !image && info.hasAudio,
    );
  }

  static Future<AudioClip?> toAudio(String projectId, String path, AudioKind kind, double start, {String? title}) async {
    final local = path.startsWith('assets/') ? path : await _persist(projectId, path);
    final probePath = path.startsWith('assets/') ? null : local;
    double dur = 0;
    if (probePath != null) {
      final info = await FfmpegService.instance.probe(probePath);
      if (!info.hasAudio) return null;
      dur = info.duration;
    }
    return AudioClip(
      id: newId(),
      path: local,
      kind: kind,
      start: start,
      sourceDuration: dur > 0 ? dur : 30.0,
      title: title ?? path.split('/').last,
    );
  }
}
