// Color filter presets. Each preset is a set of parameters consumed by Look.
import 'dart:ui';

class FilterDef {
  const FilterDef(
    this.id,
    this.name,
    this.category, {
    this.brightness = 0,
    this.contrast = 0,
    this.saturation = 0,
    this.warmth = 0,
    this.tint = 0,
    this.fade = 0,
    this.sepia = 0,
    this.vignette = 0,
    this.mono = false,
    this.pro = false,
    this.swatch = const Color(0xFF888888),
  });
  final String id, name, category;
  final double brightness, contrast, saturation, warmth, tint, fade, sepia, vignette;
  final bool mono, pro;
  final Color swatch;
}

class FilterCatalog {
  FilterCatalog._();

  static const categories = ['Portrait', 'Vibe', 'Film', 'Mono', 'Travel'];

  static const all = <FilterDef>[
    FilterDef('clear', 'Clear', 'Portrait', brightness: .05, contrast: .05, saturation: .05, swatch: Color(0xFFE8D5C4)),
    FilterDef('peach', 'Peach', 'Portrait', brightness: .06, warmth: .35, tint: .15, saturation: .05, swatch: Color(0xFFFFB38A)),
    FilterDef('porcelain', 'Porcelain', 'Portrait', brightness: .1, contrast: -.1, saturation: -.15, fade: .2, swatch: Color(0xFFF1E7E3)),
    FilterDef('honey', 'Honey', 'Portrait', warmth: .5, saturation: .1, contrast: .05, swatch: Color(0xFFE5A43B)),
    FilterDef('neon', 'Neon', 'Vibe', contrast: .3, saturation: .5, tint: .35, swatch: Color(0xFFD13CFF), pro: true),
    FilterDef('dream', 'Dream', 'Vibe', brightness: .08, contrast: -.15, saturation: -.05, tint: .2, fade: .35, swatch: Color(0xFFC7A8FF)),
    FilterDef('cyber', 'Cyber', 'Vibe', contrast: .25, warmth: -.6, tint: .2, saturation: .3, swatch: Color(0xFF3AC7FF), pro: true),
    FilterDef('sunset', 'Sunset', 'Vibe', warmth: .7, tint: .25, contrast: .1, saturation: .2, swatch: Color(0xFFFF7A59)),
    FilterDef('kodak', 'K-Gold', 'Film', warmth: .3, contrast: .15, fade: .15, saturation: .1, vignette: .2, swatch: Color(0xFFD9A441)),
    FilterDef('fuji', 'F-Green', 'Film', warmth: -.1, tint: -.2, contrast: .1, fade: .1, swatch: Color(0xFF7FB77E)),
    FilterDef('retro', 'Retro 98', 'Film', sepia: .35, fade: .3, contrast: -.05, vignette: .3, swatch: Color(0xFFB08D57), pro: true),
    FilterDef('vhs', 'VHS', 'Film', saturation: -.2, fade: .25, warmth: .15, contrast: .1, vignette: .25, swatch: Color(0xFF8E7C93)),
    FilterDef('bw', 'B&W', 'Mono', mono: true, contrast: .15, swatch: Color(0xFF9E9E9E)),
    FilterDef('noir', 'Noir', 'Mono', mono: true, contrast: .45, brightness: -.05, vignette: .4, swatch: Color(0xFF3C3C3C), pro: true),
    FilterDef('silver', 'Silver', 'Mono', mono: true, fade: .3, brightness: .05, swatch: Color(0xFFC9C9C9)),
    FilterDef('sepia', 'Sepia', 'Mono', sepia: 1, swatch: Color(0xFF9C7A54)),
    FilterDef('ocean', 'Ocean', 'Travel', warmth: -.45, saturation: .2, contrast: .1, swatch: Color(0xFF2F8FD8)),
    FilterDef('forest', 'Forest', 'Travel', tint: -.3, saturation: .15, contrast: .1, swatch: Color(0xFF3E8E5B)),
    FilterDef('desert', 'Desert', 'Travel', warmth: .55, saturation: -.1, fade: .1, swatch: Color(0xFFD7A86E)),
    FilterDef('alpine', 'Alpine', 'Travel', warmth: -.25, brightness: .08, contrast: .2, saturation: .1, swatch: Color(0xFFA7D3F2), pro: true),
  ];

  static FilterDef? byId(String? id) {
    if (id == null) return null;
    for (final f in all) {
      if (f.id == id) return f;
    }
    return null;
  }
}
