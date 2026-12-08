// Video effects (applied over a time range of the composed video) and clip
// transitions. Each entry knows how to render itself in FFmpeg; the preview
// approximations live in features/editor/preview/effect_preview.dart.

class EffectDef {
  const EffectDef(this.id, this.name, this.category, this.icon, this.ffmpeg, {this.pro = false});
  final String id, name, category;
  final String icon; // emoji used as thumbnail
  final bool pro;

  /// Builds the FFmpeg chain for intensity [k] (0..1) on a W×H canvas.
  /// The chain is applied to a copy of the video and overlaid only between start/end,
  /// so it may use filters without timeline support.
  final String Function(double k, int w, int h) ffmpeg;
}

String _f(double v) => v.toStringAsFixed(3);

class EffectCatalog {
  EffectCatalog._();

  static const categories = [
    'Blur', 'Glass', 'Shake', 'Dizzy', '3D Space', 'Glitter', 'Distort', 'Lines', 'Ripped Paper', 'Retro', 'Lens', 'Flair'
  ];

  static final all = <EffectDef>[
    // Blur
    EffectDef('blur_soft', 'Soft Blur', 'Blur', '🌫️', (k, w, h) => 'gblur=sigma=${_f(2 + k * 22)}'),
    EffectDef('blur_motion', 'Motion Blur', 'Blur', '💨', (k, w, h) => 'tmix=frames=${(3 + k * 6).round()}'),
    EffectDef('blur_focus', 'Focus Pull', 'Blur', '🎯',
        (k, w, h) => 'boxblur=luma_radius=${(2 + k * 14).round()}:luma_power=1,vignette=angle=0.9'),
    // Glass
    EffectDef('glass_frost', 'Frosted Glass', 'Glass', '🧊',
        (k, w, h) => 'gblur=sigma=${_f(3 + k * 6)},noise=alls=${(8 + k * 25).round()}:allf=t,eq=brightness=0.05'),
    EffectDef('glass_prism', 'Prism', 'Glass', '🔷',
        (k, w, h) => 'rgbashift=rh=${(-4 - k * 12).round()}:bh=${(4 + k * 12).round()}:gv=${(2 + k * 6).round()}',
        pro: true),
    // Shake
    EffectDef('shake', 'Shake', 'Shake', '📳', (k, w, h) {
      final z = _f(1 - 0.04 - 0.06 * k);
      return 'crop=w=iw*$z:h=ih*$z:x=(iw-ow)/2*(1+sin(t*47)):y=(ih-oh)/2*(1+cos(t*53)),scale=$w:$h';
    }),
    EffectDef('shake_hard', 'Earthquake', 'Shake', '🌋', (k, w, h) {
      final z = _f(1 - 0.08 - 0.1 * k);
      return 'crop=w=iw*$z:h=ih*$z:x=(iw-ow)/2*(1+sin(t*91)*cos(t*13)):y=(ih-oh)/2*(1+cos(t*83)),scale=$w:$h';
    }, pro: true),
    // Dizzy
    EffectDef('dizzy', 'Dizzy', 'Dizzy', '😵', (k, w, h) {
      return 'rotate=a=${_f(0.03 + 0.1 * k)}*sin(t*5):fillcolor=black,scale=iw*1.2:ih*1.2,crop=$w:$h';
    }),
    EffectDef('dizzy_spin', 'Spin Out', 'Dizzy', '🌀',
        (k, w, h) => 'rotate=a=t*${_f(0.5 + 2 * k)}:fillcolor=black,scale=iw*1.4:ih*1.4,crop=$w:$h', pro: true),
    // 3D space
    EffectDef('space_zoom', '3D Zoom', '3D Space', '🪐',
        (k, w, h) => 'scale=iw*${_f(1.08 + 0.15 * k)}:-2,crop=$w:$h,rgbashift=rh=-${(2 + k * 8).round()}:bh=${(2 + k * 8).round()}'),
    EffectDef('space_warp', 'Warp Speed', '3D Space', '🚀',
        (k, w, h) => 'lenscorrection=k1=${_f(0.2 + 0.4 * k)}:k2=0.1,tmix=frames=4', pro: true),
    // Glitter
    EffectDef('glitter', 'Glitter', 'Glitter', '✨',
        (k, w, h) => 'noise=alls=${(20 + 50 * k).round()}:allf=t+u,eq=brightness=0.05:saturation=1.3'),
    EffectDef('stars', 'Starlight', 'Glitter', '🌟',
        (k, w, h) => 'curves=preset=lighter,noise=c0s=${(10 + 40 * k).round()}:c0f=t,gblur=sigma=1'),
    // Distort
    EffectDef('glitch', 'Glitch', 'Distort', '👾',
        (k, w, h) => 'rgbashift=rh=${(6 + 20 * k).round()}:bv=${(4 + 10 * k).round()}:edge=wrap,noise=alls=${(10 + 20 * k).round()}:allf=t'),
    EffectDef('fisheye', 'Bulge', 'Distort', '🐟', (k, w, h) => 'lenscorrection=k1=${_f(0.2 + 0.5 * k)}:k2=0.05'),
    EffectDef('pinch', 'Pinch', 'Distort', '🤏', (k, w, h) => 'lenscorrection=k1=${_f(-0.2 - 0.4 * k)}:k2=0.0'),
    // Lines
    EffectDef('scanlines', 'Scanlines', 'Lines', '📺',
        (k, w, h) => 'drawgrid=w=iw:h=${(3 + (1 - k) * 4).round()}:t=1:c=black@${_f(0.25 + 0.5 * k)}'),
    EffectDef('grid', 'Grid', 'Lines', '🔲',
        (k, w, h) => 'drawgrid=w=${(w / 8).round()}:h=${(w / 8).round()}:t=2:c=white@${_f(0.15 + 0.4 * k)}'),
    // Ripped paper
    EffectDef('paper', 'Torn Paper', 'Ripped Paper', '📃',
        (k, w, h) => 'edgedetect=mode=colormix:high=${_f(0.3 - 0.2 * k)},eq=brightness=0.08:contrast=1.2,vignette=angle=0.8'),
    EffectDef('sketch', 'Sketch', 'Ripped Paper', '✏️',
        (k, w, h) => 'edgedetect=low=0.05:high=${_f(0.25 - 0.15 * k)},negate', pro: true),
    // Retro / analog
    EffectDef('vhs', 'VHS', 'Retro', '📼',
        (k, w, h) => 'curves=preset=vintage,noise=alls=${(10 + 25 * k).round()}:allf=t,rgbashift=rh=${(2 + 4 * k).round()},vignette'),
    EffectDef('film8', 'Super 8', 'Retro', '🎞️',
        (k, w, h) => 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131,noise=alls=${(15 + 30 * k).round()}:allf=t,vignette=angle=0.9'),
    EffectDef('pixel', 'Pixel 8-bit', 'Retro', '🕹️', (k, w, h) {
      final f = (8 + 24 * k).round();
      return 'scale=iw/$f:-2,scale=$w:$h:flags=neighbor';
    }, pro: true),
    // Lens
    EffectDef('lens_vignette', 'Dark Lens', 'Lens', '🔭', (k, w, h) => 'vignette=angle=${_f(0.6 + 0.6 * k)}'),
    EffectDef('lens_tilt', 'Tilt-Shift', 'Lens', '🏙️',
        (k, w, h) => 'eq=saturation=1.4,gblur=sigma=${_f(1 + 3 * k)}', pro: true),
    // Flair
    EffectDef('flare', 'Light Leak', 'Flair', '🌅',
        (k, w, h) => 'colorbalance=rs=${_f(0.15 + 0.3 * k)}:gs=${_f(0.05 + 0.1 * k)}:rh=${_f(0.1 + 0.2 * k)},curves=preset=lighter'),
    EffectDef('flash', 'Flash', 'Flair', '⚡',
        (k, w, h) => 'eq=brightness=${_f(0.15 + 0.35 * k)}*abs(sin(t*8)):eval=frame'),
  ];

  static EffectDef? byId(String id) {
    for (final e in all) {
      if (e.id == id) return e;
    }
    return null;
  }
}

class TransitionDef {
  const TransitionDef(this.id, this.name, this.category, this.xfade, this.icon, {this.pro = false});
  final String id, name, category;
  final String xfade; // FFmpeg xfade transition name
  final String icon;
  final bool pro;
}

class TransitionCatalog {
  TransitionCatalog._();
  static const categories = ['Basic', 'Glitch', 'Zoom', 'Slide', '3D', 'Light leak'];

  static const all = <TransitionDef>[
    TransitionDef('fade', 'Fade', 'Basic', 'fade', '◐'),
    TransitionDef('dissolve', 'Dissolve', 'Basic', 'dissolve', '░'),
    TransitionDef('black', 'Dip to Black', 'Basic', 'fadeblack', '■'),
    TransitionDef('wipe', 'Wipe', 'Basic', 'wipeleft', '▶'),
    TransitionDef('pixelize', 'Pixelize', 'Glitch', 'pixelize', '▦'),
    TransitionDef('slice', 'Slices', 'Glitch', 'hlslice', '☰', pro: true),
    TransitionDef('hblur', 'Speed Blur', 'Glitch', 'hblur', '≋'),
    TransitionDef('grays', 'Glitch Gray', 'Glitch', 'fadegrays', '▤', pro: true),
    TransitionDef('zoomin', 'Zoom In', 'Zoom', 'zoomin', '⊕'),
    TransitionDef('circleopen', 'Circle Open', 'Zoom', 'circleopen', '◯'),
    TransitionDef('circlecrop', 'Iris', 'Zoom', 'circlecrop', '◉', pro: true),
    TransitionDef('slideleft', 'Slide Left', 'Slide', 'slideleft', '⇠'),
    TransitionDef('slideright', 'Slide Right', 'Slide', 'slideright', '⇢'),
    TransitionDef('slideup', 'Slide Up', 'Slide', 'slideup', '⇡'),
    TransitionDef('smoothleft', 'Smooth Push', 'Slide', 'smoothleft', '⇇'),
    TransitionDef('squeezeh', 'Squeeze', '3D', 'squeezeh', '⇔'),
    TransitionDef('squeezev', 'Flip', '3D', 'squeezev', '⇕', pro: true),
    TransitionDef('cover', 'Cube Cover', '3D', 'coverleft', '❒', pro: true),
    TransitionDef('white', 'Flash White', 'Light leak', 'fadewhite', '☀'),
    TransitionDef('radial', 'Sun Sweep', 'Light leak', 'radial', '✺'),
    TransitionDef('diag', 'Light Diagonal', 'Light leak', 'diagtl', '◩', pro: true),
  ];

  static TransitionDef? byId(String? id) {
    for (final e in all) {
      if (e.id == id) return e;
    }
    return null;
  }
}
