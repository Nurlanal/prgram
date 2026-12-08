// Stickers, text presets, caption presets, intro/outro, templates, tutorials.
import '../models/project.dart';

class StickerCatalog {
  StickerCatalog._();
  static const emojiGroups = <String, List<String>>{
    'Smileys': ['😀', '😂', '🥹', '😍', '😎', '🤩', '🥳', '😭', '😱', '🤯', '😴', '🤔', '😏', '🙃', '😇', '🤪'],
    'Love': ['❤️', '💜', '💖', '💘', '💕', '😘', '🥰', '💋', '🌹', '💍', '💐', '🫶'],
    'Fun': ['🔥', '✨', '⭐', '🌟', '💥', '💯', '🎉', '🎊', '🎈', '👑', '💎', '🚀'],
    'Hands': ['👍', '👏', '🙌', '🤝', '✌️', '🤞', '👌', '🤙', '👋', '💪', '👉', '👆'],
    'Nature': ['🌸', '🌈', '☀️', '🌙', '⛄', '🌊', '🍀', '🌴', '🍁', '🌵', '🐶', '🐱'],
    'Food': ['🍕', '🍔', '🍟', '🍩', '🍦', '🍓', '🍉', '☕', '🧋', '🍰', '🥐', '🍿'],
    'Azerbaijan': ['🇦🇿', '🔥', '🏙️', '🌊', '🫖', '🍇', '🎶', '🕌', '⛰️', '🍑', '🌰', '🎻'],
  };

  /// Animated stickers: an emoji plus a loop animation (rendered as an animated overlay).
  static const animated = <(String, String)>[
    ('🔥', 'pulse'), ('❤️', 'pulse'), ('⭐', 'spin'), ('🎉', 'swing'), ('👀', 'wobble'), ('💯', 'pulse'),
    ('🎈', 'float'), ('👑', 'swing'), ('✨', 'spin'), ('💥', 'pulse'), ('😂', 'wobble'), ('🚀', 'float'),
  ];
}

/// A ready-made text look.
class TextPreset {
  const TextPreset(this.id, this.name, this.build, {this.pro = false});
  final String id, name;
  final bool pro;
  final TextData Function(String text) build;
}

class TextPresets {
  TextPresets._();

  static const fonts = <(String, String)>[
    ('sans-serif', 'Sans'),
    ('serif', 'Serif'),
    ('monospace', 'Mono'),
    ('sans-serif-condensed', 'Condensed'),
    ('sans-serif-light', 'Light'),
    ('sans-serif-black', 'Black'),
    ('cursive', 'Script'),
    ('casual', 'Casual'),
  ];

  static final styles = <TextPreset>[
    TextPreset('classic', 'Classic', (t) => TextData(text: t)),
    TextPreset('outline', 'Outline', (t) => TextData(text: t, strokeWidth: 6, strokeColor: 0xFF000000)),
    TextPreset('shadow', 'Shadow', (t) => TextData(text: t, shadow: true)),
    TextPreset('box', 'Box', (t) => TextData(text: t, color: 0xFF000000, bgColor: 0xFFFFFFFF)),
    TextPreset('neon', 'Neon', (t) => TextData(text: t, color: 0xFFFF4FD8, shadow: true, shadowColor: 0xFFFF00C8)),
    TextPreset('yellow', 'Pop Yellow',
        (t) => TextData(text: t, color: 0xFFFFE14D, strokeWidth: 7, strokeColor: 0xFF000000, fontFamily: 'sans-serif-black')),
    TextPreset('purple', 'Nurpro', (t) => TextData(text: t, color: 0xFFFFFFFF, bgColor: 0xFF7B2FF7)),
    TextPreset('typewriter', 'Typewriter', (t) => TextData(text: t, fontFamily: 'monospace', bold: false, color: 0xFFF4F2FA),
        pro: true),
    TextPreset('script', 'Script', (t) => TextData(text: t, fontFamily: 'cursive', fontSize: 60, shadow: true)),
    TextPreset('serif', 'Elegant', (t) => TextData(text: t, fontFamily: 'serif', italic: true, bold: false, letterSpacing: 2)),
  ];

  /// Caption presets for auto captions.
  static final captionStyles = <TextPreset>[
    TextPreset('cap_clean', 'Clean', (t) => TextData(text: t, fontSize: 40, strokeWidth: 4, isCaption: true)),
    TextPreset('cap_box', 'Box', (t) => TextData(text: t, fontSize: 38, color: 0xFFFFFFFF, bgColor: 0xCC000000, isCaption: true)),
    TextPreset('cap_pop', 'Pop', (t) => TextData(text: t, fontSize: 46, color: 0xFFFFE14D, strokeWidth: 7, fontFamily: 'sans-serif-black', isCaption: true)),
    TextPreset('cap_brand', 'Nurpro', (t) => TextData(text: t, fontSize: 40, bgColor: 0xFF7B2FF7, isCaption: true)),
    TextPreset('cap_soft', 'Soft', (t) => TextData(text: t, fontSize: 36, bold: false, shadow: true, isCaption: true)),
  ];

  static TextPreset? byId(String id) {
    for (final p in [...styles, ...captionStyles]) {
      if (p.id == id) return p;
    }
    return null;
  }
}

/// Intro / outro title cards (added as text overlays with animations).
class IntroOutro {
  const IntroOutro(this.id, this.name, this.isIntro, this.lines, this.presetId, this.animIn, this.animOut);
  final String id, name;
  final bool isIntro;
  final List<String> lines;
  final String presetId, animIn, animOut;

  static const all = <IntroOutro>[
    IntroOutro('in_vlog', 'Vlog Day', true, ['MY DAY', 'vlog'], 'yellow', 'zoom_in', 'fade_out'),
    IntroOutro('in_travel', 'Travel', true, ['BAKU', '2026'], 'serif', 'slide_up_in', 'fade_out'),
    IntroOutro('in_neon', 'Neon Title', true, ['NEW VIDEO'], 'neon', 'zoom_out_in', 'blowup_out'),
    IntroOutro('in_brand', 'Brand', true, ['Nurpro'], 'purple', 'spin_in', 'zoom_out'),
    IntroOutro('out_follow', 'Follow me', false, ['Follow for more', '@username'], 'box', 'slide_up_in', 'fade_out'),
    IntroOutro('out_thanks', 'Thanks', false, ['Thanks for watching!'], 'script', 'fade_in', 'fade_out'),
    IntroOutro('out_sub', 'Subscribe', false, ['LIKE · SHARE · SUBSCRIBE'], 'yellow', 'drop_in', 'sink_out'),
  ];
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

enum SlotType { video, photo, any }

class TemplateSlot {
  const TemplateSlot(this.type, this.label);
  final SlotType type;
  final String label;
}

class TemplateDef {
  const TemplateDef(this.id, this.titleKey, this.descKey, this.emoji, this.slots, this.gradient, {this.pro = false});
  final String id, titleKey, descKey, emoji;
  final List<TemplateSlot> slots;
  final List<int> gradient;
  final bool pro;
}

class TemplateCatalog {
  TemplateCatalog._();
  static const all = <TemplateDef>[
    TemplateDef('sky', 'tpl.sky', 'tpl.sky.d', '🌅',
        [TemplateSlot(SlotType.video, 'Video'), TemplateSlot(SlotType.photo, 'Sky')], [0xFF2B5876, 0xFF4E4376]),
    TemplateDef('giant', 'tpl.giant', 'tpl.giant.d', '🦖',
        [TemplateSlot(SlotType.any, 'Background'), TemplateSlot(SlotType.photo, 'Person')], [0xFF134E5E, 0xFF71B280]),
    TemplateDef('cutout_collage', 'tpl.cutoutCollage', 'tpl.cutoutCollage.d', '✂️', [
      TemplateSlot(SlotType.photo, '1'),
      TemplateSlot(SlotType.photo, '2'),
      TemplateSlot(SlotType.photo, '3'),
    ], [0xFFFF512F, 0xFFDD2476]),
    TemplateDef('trick3d', 'tpl.trick3d', 'tpl.trick3d.d', '🧊', [TemplateSlot(SlotType.photo, 'Photo')],
        [0xFF0F2027, 0xFF2C5364], pro: true),
    TemplateDef('outfit', 'tpl.outfit', 'tpl.outfit.d', '👗', [
      TemplateSlot(SlotType.any, '1'),
      TemplateSlot(SlotType.any, '2'),
      TemplateSlot(SlotType.any, '3'),
      TemplateSlot(SlotType.any, '4'),
    ], [0xFF8E2DE2, 0xFFF107A3]),
  ];
}

// ---------------------------------------------------------------------------
// Tutorials
// ---------------------------------------------------------------------------

class Tutorial {
  const Tutorial(this.titleKey, this.emoji, this.minutes, this.steps, {this.videoUrl});
  final String titleKey, emoji;
  final int minutes;
  final List<List<String>> steps; // [az, en, ru] per step
  /// Optional hosted how-to video (set your CDN URL); the in-app animated steps are shown otherwise.
  final String? videoUrl;

  static const all = <Tutorial>[
    Tutorial('tut.firstEdit', '🎬', 1, [
      ['"Yeni layihə" → Video seçin', 'Tap "New Project" → Video', 'Нажмите «Новый проект» → Видео'],
      ['Klipi seçib "Böl" ilə hissələrə ayırın', 'Select a clip and tap Split', 'Выберите клип и нажмите «Разделить»'],
      ['Kliplərin arasındakı ağ düyməyə toxunub keçid əlavə edin', 'Tap the white button between clips to add a transition', 'Нажмите белую кнопку между клипами для перехода'],
      ['"İxrac" → 1080p → Paylaş', 'Export → 1080p → Share', 'Экспорт → 1080p → Поделиться'],
    ]),
    Tutorial('tut.captions', '💬', 1, [
      ['Alt menyuda "Subtitrlər"ə toxunun', 'Tap Captions in the bottom bar', 'Нажмите «Субтитры» внизу'],
      ['Danışıq dilini seçin (Azərbaycanca da var)', 'Choose the spoken language (Azerbaijani supported)', 'Выберите язык речи (есть азербайджанский)'],
      ['Stil seçin və "Yarat"', 'Choose a style and tap Generate', 'Выберите стиль и нажмите «Создать»'],
      ['Mətnə toxunub səhvləri düzəldin', 'Tap any caption to fix words', 'Нажмите на субтитр, чтобы исправить'],
    ]),
    Tutorial('tut.keyframes', '🔑', 2, [
      ['Mətn və ya stiker əlavə edin', 'Add a text or sticker', 'Добавьте текст или стикер'],
      ['Başlanğıcda ◆ Keyframe düyməsinə toxunun', 'At the start, tap ◆ Keyframe', 'В начале нажмите ◆ Ключ. кадр'],
      ['Oynatma xəttini irəli çəkin, obyekti hərəkət etdirin', 'Move the playhead, then drag/scale the object', 'Сдвиньте плейхед и переместите объект'],
      ['Yeni keyframe avtomatik yaranır — animasiya hazırdır', 'A new keyframe is created — animation done', 'Новый ключ создаётся автоматически'],
    ]),
    Tutorial('tut.greenScreen', '🟩', 1, [
      ['Fon videosunu əsas xəttə qoyun', 'Put the background video on the main track', 'Поместите фон на основную дорожку'],
      ['Yaşıl ekran videosunu "Overlay" ilə əlavə edin', 'Add the green-screen clip with Overlay', 'Добавьте зелёный фон через «Оверлей»'],
      ['"Xromakey" → rəngi seçin → oxşarlığı tənzimləyin', 'Chroma key → pick color → adjust similarity', 'Хромакей → выберите цвет → настройте схожесть'],
    ]),
    Tutorial('tut.beats', '🥁', 1, [
      ['Musiqi əlavə edin', 'Add music', 'Добавьте музыку'],
      ['AI alətləri → "Avto ritm"', 'AI tools → Auto beat', 'ИИ → Автобит'],
      ['Klipləri sarı nöqtələrdə bölün', 'Split clips on the yellow beat dots', 'Режьте клипы по жёлтым точкам'],
    ]),
    Tutorial('tut.export', '🚀', 1, [
      ['"İxrac" düyməsinə toxunun', 'Tap Export', 'Нажмите «Экспорт»'],
      ['Ölçü və kadr tezliyini seçin, fayl ölçüsünə baxın', 'Pick resolution and fps, check the file size', 'Выберите разрешение и fps'],
      ['Tətbiqdən çıxa bilərsiniz — ixrac davam edir', 'Leave the app if you want — export continues', 'Можно свернуть приложение'],
      ['TikTok, Instagram, YouTube və ya WhatsApp-a paylaşın', 'Share to TikTok, Instagram, YouTube or WhatsApp', 'Поделитесь в TikTok, Instagram, YouTube, WhatsApp'],
    ]),
  ];
}
