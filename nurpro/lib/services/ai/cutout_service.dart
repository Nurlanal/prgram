// AI cutout (background removal) using on-device ML Kit Selfie Segmentation.
// Produces a PNG with transparent background from a photo.
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:google_mlkit_selfie_segmentation/google_mlkit_selfie_segmentation.dart';

class CutoutService {
  CutoutService._();
  static final instance = CutoutService._();

  /// Removes the background of [imagePath], writes a PNG to [outPath].
  /// Returns false if no person/subject was found.
  Future<bool> cutout(String imagePath, String outPath, {int maxSide = 1280}) async {
    // 1) Decode (downscaled) so the mask and pixels share a size.
    final bytes = await File(imagePath).readAsBytes();
    final probe = await ui.instantiateImageCodec(bytes);
    final first = (await probe.getNextFrame()).image;
    final scale = (maxSide / (first.width > first.height ? first.width : first.height)).clamp(0.0, 1.0);
    final tw = (first.width * scale).round(), th = (first.height * scale).round();
    first.dispose();
    final codec = await ui.instantiateImageCodec(bytes, targetWidth: tw, targetHeight: th);
    final img = (await codec.getNextFrame()).image;

    // 2) Feed ML Kit the same downscaled image (as PNG) so mask == pixels.
    final pngIn = await img.toByteData(format: ui.ImageByteFormat.png);
    final tmp = File('$outPath.in.png');
    await tmp.writeAsBytes(pngIn!.buffer.asUint8List());
    final segmenter = SelfieSegmenter(mode: SegmenterMode.single, enableRawSizeMask: true);
    final mask = await segmenter.processImage(InputImage.fromFilePath(tmp.path));
    await segmenter.close();
    try {
      tmp.deleteSync();
    } catch (_) {}
    if (mask == null) return false;

    // 3) Apply confidences as alpha (soft edge between 0.35 and 0.65).
    final rgba = (await img.toByteData(format: ui.ImageByteFormat.rawRgba))!.buffer.asUint8List();
    final out = Uint8List.fromList(rgba);
    var any = 0;
    for (var y = 0; y < th; y++) {
      final my = (y * mask.height / th).floor().clamp(0, mask.height - 1);
      for (var x = 0; x < tw; x++) {
        final mx = (x * mask.width / tw).floor().clamp(0, mask.width - 1);
        final c = mask.confidences[my * mask.width + mx];
        final a = ((c - 0.35) / 0.3).clamp(0.0, 1.0);
        if (a > 0.5) any++;
        final i = (y * tw + x) * 4;
        // Premultiplied input from rawRgba? rawRgba is unpremultiplied; scale alpha only.
        out[i + 3] = (out[i + 3] * a).round();
      }
    }
    img.dispose();
    if (any < (tw * th) * 0.005) return false;

    final completer = await _encode(out, tw, th);
    await File(outPath).writeAsBytes(completer);
    return true;
  }

  Future<Uint8List> _encode(Uint8List rgba, int w, int h) async {
    final buf = await ui.ImmutableBuffer.fromUint8List(rgba);
    final desc = ui.ImageDescriptor.raw(buf, width: w, height: h, pixelFormat: ui.PixelFormat.rgba8888);
    final codec = await desc.instantiateCodec();
    final image = (await codec.getNextFrame()).image;
    final png = await image.toByteData(format: ui.ImageByteFormat.png);
    image.dispose();
    return png!.buffer.asUint8List();
  }
}
