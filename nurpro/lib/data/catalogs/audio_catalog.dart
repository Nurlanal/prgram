// Built-in audio: royalty-free music, sound effects and voice changer presets.
//
// LICENSING: every bundled track/SFX in assets/music and assets/sfx was
// generated procedurally by tool/generate_audio.py for this project, so the
// app owner holds all rights. If you add third-party music, only add tracks you
// have a written license for, and record the license in `license` below.

class AudioAsset {
  const AudioAsset(this.id, this.title, this.asset, this.category, this.duration,
      {this.license = 'Original (Nurpro), royalty-free', this.bpm = 0, this.pro = false});
  final String id, title, asset, category, license;
  final double duration;
  final int bpm;
  final bool pro;
}

class MusicCatalog {
  MusicCatalog._();
  static const moods = ['Happy', 'Chill', 'Energetic', 'Cinematic', 'Lo-fi', 'Romantic'];

  static const tracks = <AudioAsset>[
    AudioAsset('m_sunny', 'Sunny Steps', 'assets/music/sunny_steps.m4a', 'Happy', 32, bpm: 120),
    AudioAsset('m_party', 'Pocket Party', 'assets/music/pocket_party.m4a', 'Happy', 32, bpm: 128),
    AudioAsset('m_breeze', 'Caspian Breeze', 'assets/music/caspian_breeze.m4a', 'Chill', 32, bpm: 90),
    AudioAsset('m_drive', 'Night Drive', 'assets/music/night_drive.m4a', 'Energetic', 32, bpm: 140),
    AudioAsset('m_pulse', 'Neon Pulse', 'assets/music/neon_pulse.m4a', 'Energetic', 32, bpm: 150, pro: true),
    AudioAsset('m_epic', 'Rising Tower', 'assets/music/rising_tower.m4a', 'Cinematic', 32, bpm: 80),
    AudioAsset('m_lofi', 'Rainy Desk', 'assets/music/rainy_desk.m4a', 'Lo-fi', 32, bpm: 85),
    AudioAsset('m_love', 'Old Town Love', 'assets/music/old_town_love.m4a', 'Romantic', 32, bpm: 72),
  ];
}

class SfxCatalog {
  SfxCatalog._();
  static const effects = <AudioAsset>[
    AudioAsset('s_whoosh', 'Whoosh', 'assets/sfx/whoosh.m4a', 'Transition', 1),
    AudioAsset('s_swoosh', 'Swoosh Up', 'assets/sfx/swoosh_up.m4a', 'Transition', 1),
    AudioAsset('s_pop', 'Pop', 'assets/sfx/pop.m4a', 'Cartoon', .3),
    AudioAsset('s_boing', 'Boing', 'assets/sfx/boing.m4a', 'Cartoon', .8),
    AudioAsset('s_ding', 'Ding', 'assets/sfx/ding.m4a', 'UI', 1.5),
    AudioAsset('s_click', 'Click', 'assets/sfx/click.m4a', 'UI', .2),
    AudioAsset('s_notify', 'Notification', 'assets/sfx/notify.m4a', 'UI', .8),
    AudioAsset('s_boom', 'Boom', 'assets/sfx/boom.m4a', 'Impact', 2),
    AudioAsset('s_hit', 'Bass Hit', 'assets/sfx/bass_hit.m4a', 'Impact', 1),
    AudioAsset('s_shutter', 'Camera Shutter', 'assets/sfx/shutter.m4a', 'Everyday', .4),
    AudioAsset('s_heart', 'Heartbeat', 'assets/sfx/heartbeat.m4a', 'Everyday', 2),
    AudioAsset('s_applause', 'Crowd Noise', 'assets/sfx/crowd.m4a', 'Everyday', 3),
  ];
}

class VoiceEffect {
  const VoiceEffect(this.id, this.name, this.icon, this.ffmpeg, {this.pro = false});
  final String id, name, icon;
  final String ffmpeg; // audio filter chain (44.1kHz input assumed)
  final bool pro;
}

class VoiceEffects {
  VoiceEffects._();
  static const all = <VoiceEffect>[
    VoiceEffect('chipmunk', 'Chipmunk', '🐿️', 'asetrate=44100*1.45,aresample=44100,atempo=0.69'),
    VoiceEffect('deep', 'Deep', '🧔', 'asetrate=44100*0.75,aresample=44100,atempo=1.333'),
    VoiceEffect('monster', 'Monster', '👹', 'asetrate=44100*0.6,aresample=44100,atempo=1.667,aecho=0.8:0.7:30:0.4',
        pro: true),
    VoiceEffect('robot', 'Robot', '🤖', 'aecho=0.8:0.88:8:0.5,flanger=delay=2:depth=2:speed=8'),
    VoiceEffect('echo', 'Echo', '🏔️', 'aecho=0.8:0.9:400|700:0.35|0.2'),
    VoiceEffect('radio', 'Radio', '📻', 'highpass=f=500,lowpass=f=3000,acompressor'),
    VoiceEffect('megaphone', 'Megaphone', '📢', 'highpass=f=800,lowpass=f=2500,acrusher=bits=8:mix=0.3,volume=1.5'),
    VoiceEffect('vibrato', 'Vibrato', '〰️', 'vibrato=f=6:d=0.6'),
    VoiceEffect('underwater', 'Underwater', '🌊', 'lowpass=f=500,aecho=0.8:0.6:60:0.5', pro: true),
    VoiceEffect('alien', 'Alien', '👽', 'asetrate=44100*1.2,aresample=44100,atempo=0.833,chorus=0.6:0.9:50|60:0.4|0.32:0.25|0.4:2|1.3',
        pro: true),
  ];
  static VoiceEffect? byId(String? id) {
    for (final v in all) {
      if (v.id == id) return v;
    }
    return null;
  }

  /// Noise reduction + clarity chain used by "Voice Enhance".
  static const enhanceChain = 'highpass=f=80,afftdn=nf=-25:nt=w,lowpass=f=12000,'
      'equalizer=f=3000:t=q:w=1.5:g=3,acompressor=threshold=-18dB:ratio=3:attack=10:release=150,'
      'loudnorm=I=-16:TP=-1.5:LRA=11';
}
