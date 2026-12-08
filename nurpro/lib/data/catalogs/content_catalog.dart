// Stickers, text presets, caption presets, intro/outro.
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
