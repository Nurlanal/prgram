/* Orb Temple - procedural sound effects and music (Web Audio, no external files) */
(function () {
  'use strict';
  const OT = globalThis.OT;

  const Audio = {
    ctx: null, master: null, musicGain: null, sfxGain: null, noise: null,
    musicOn: true, sfxOn: true, playingMusic: null, timer: null,
    nextNoteTime: 0, step: 0, bar: 0, lastSfx: {},

    init() {
      if (this.ctx) return;
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
      const c = this.ctx;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      comp.connect(c.destination);
      this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(comp);
      this.musicGain = c.createGain(); this.musicGain.gain.value = 0.32; this.musicGain.connect(this.master);
      this.sfxGain = c.createGain(); this.sfxGain.gain.value = 0.75; this.sfxGain.connect(this.master);
      const len = c.sampleRate;
      this.noise = c.createBuffer(1, len, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },
    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); },

    setMusic(on) { this.musicOn = on; if (!on) this.stopMusic(); else if (this.wantMusic) this.playMusic(this.wantMusic); },
    setSfx(on) { this.sfxOn = on; },

    // ------------------------------------------------------------- primitives
    tone(freq, t, dur, type, vol, dest, freqEnd, attack) {
      const c = this.ctx; if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
      const a = attack || 0.005;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.sfxGain);
      o.start(t); o.stop(t + dur + 0.05);
    },
    noiseHit(t, dur, vol, ftype, freq, dest, q, freqEnd) {
      const c = this.ctx; if (!c) return;
      const src = c.createBufferSource(); src.buffer = this.noise;
      const f = c.createBiquadFilter(); f.type = ftype || 'highpass'; f.frequency.setValueAtTime(freq || 4000, t);
      if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
      f.Q.value = q || 0.8;
      const g = c.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
      src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
    },

    // ------------------------------------------------------------- sound effects
    sfx(name, arg) {
      if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.lastSfx[name] && now - this.lastSfx[name] < 0.03) return; // throttle
      this.lastSfx[name] = now;
      const t = now + 0.005;
      switch (name) {
        case 'shoot':
          this.tone(520, t, 0.12, 'triangle', 0.35, null, 220);
          this.noiseHit(t, 0.08, 0.18, 'bandpass', 2500, null, 1.2, 800);
          break;
        case 'insert':
          this.tone(900, t, 0.06, 'square', 0.08, null, 600);
          this.tone(260, t, 0.08, 'sine', 0.3, null, 160);
          break;
        case 'match': {
          const c = Math.min(arg || 1, 8);
          const base = 440 * Math.pow(2, (c - 1) * 3 / 12);
          this.tone(base, t, 0.25, 'sine', 0.35);
          this.tone(base * 1.5, t + 0.05, 0.25, 'sine', 0.25);
          this.tone(base * 2, t + 0.1, 0.35, 'triangle', 0.18);
          this.noiseHit(t, 0.18, 0.2, 'highpass', 5000);
          break;
        }
        case 'bomb':
          this.noiseHit(t, 0.9, 0.9, 'lowpass', 1800, null, 0.7, 80);
          this.tone(140, t, 0.7, 'sine', 0.8, null, 35);
          break;
        case 'swap':
          this.tone(500, t, 0.08, 'sine', 0.25, null, 800);
          this.tone(800, t + 0.06, 0.08, 'sine', 0.2, null, 500);
          break;
        case 'power':
          [523, 659, 784, 1046].forEach((f, i) => this.tone(f, t + i * 0.06, 0.22, 'triangle', 0.25));
          break;
        case 'warn':
          this.tone(70, t, 0.22, 'sine', 0.7, null, 45);
          this.tone(70, t + 0.24, 0.22, 'sine', 0.5, null, 45);
          break;
        case 'win':
          [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, t + i * 0.11, 0.35, i % 2 ? 'triangle' : 'sine', 0.3));
          break;
        case 'lose':
          this.tone(400, t, 1.4, 'sawtooth', 0.12, null, 60);
          this.tone(300, t + 0.1, 1.4, 'sine', 0.3, null, 40);
          break;
        case 'life':
          [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, t + i * 0.08, 0.25, 'sine', 0.3));
          break;
        case 'button':
          this.tone(660, t, 0.06, 'sine', 0.2, null, 880);
          break;
        case 'star':
          this.tone(1046 * (1 + (arg || 0) * 0.25), t, 0.4, 'triangle', 0.3);
          this.noiseHit(t, 0.2, 0.15, 'highpass', 6000);
          break;
        case 'tick':
          this.tone(1500, t, 0.04, 'square', 0.06);
          break;
      }
    },

    // ------------------------------------------------------------- music
    // Original procedural "jungle temple" groove: hand drums, shaker, marimba and bass.
    playMusic(kind) {
      this.wantMusic = kind;
      if (!this.musicOn || !this.ctx) return;
      if (this.playingMusic === kind) return;
      this.stopMusic();
      this.playingMusic = kind;
      this.bpm = kind === 'menu' ? 84 : 100;
      this.step = 0; this.bar = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.1;
      this.mrng = OT.rng(kind === 'menu' ? 77 : 1234 + Math.floor(Math.random() * 1000));
      this.melody = this.makeMelody();
      this.timer = setInterval(() => this.schedule(), 30);
    },
    stopMusic() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null; this.playingMusic = null;
    },
    makeMelody() {
      // A minor pentatonic phrase, 32 steps, mostly on off-beats for a lilting feel
      const scale = [0, 3, 5, 7, 10, 12, 15, 17];
      const mel = [];
      let idx = 3;
      for (let i = 0; i < 32; i++) {
        const play = (i % 4 === 0) ? this.mrng() < 0.75 : (i % 2 === 0 ? this.mrng() < 0.45 : this.mrng() < 0.15);
        if (play) { idx = OT.clamp(idx + Math.floor(this.mrng() * 5) - 2, 0, scale.length - 1); mel.push(scale[idx]); }
        else mel.push(null);
      }
      return mel;
    },
    schedule() {
      const c = this.ctx; if (!c || !this.playingMusic) return;
      const spb = 60 / this.bpm / 4; // 16th-note
      while (this.nextNoteTime < c.currentTime + 0.12) {
        this.playStep(this.step, this.nextNoteTime);
        this.nextNoteTime += spb;
        this.step++;
        if (this.step % 32 === 0) {
          this.bar++;
          if (this.bar % 4 === 0) this.melody = this.makeMelody();
        }
      }
    },
    playStep(step, t) {
      const g = this.musicGain;
      const s = step % 32;
      const menu = this.playingMusic === 'menu';
      const chords = [57, 53, 55, 52]; // A, F, G, E (midi roots, octave 3)
      const root = chords[Math.floor(step / 16) % 4];
      const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
      const b = s % 16;
      // drums
      if (!menu) {
        if (b === 0 || b === 10) this.tone(120, t, 0.28, 'sine', 0.75, g, 48);
        if (b === 6 || b === 14) this.tone(190, t, 0.18, 'sine', 0.45, g, 120);
        if (b === 4 || b === 12) this.tone(260, t, 0.12, 'triangle', 0.25, g, 200);
      } else if (b === 0) this.tone(110, t, 0.5, 'sine', 0.45, g, 55);
      if (s % 2 === 0) this.noiseHit(t, 0.05, b % 4 === 2 ? 0.16 : 0.07, 'highpass', 7000, g);
      // bass
      if (b === 0 || b === 7 || (!menu && b === 11)) this.tone(mf(root - 24), t, 0.45, 'triangle', 0.4, g, null, 0.01);
      // marimba melody
      const n = this.melody[s];
      if (n != null && (!menu || s % 2 === 0)) {
        const f = mf(69 + n);
        this.tone(f, t, 0.5, 'sine', 0.22, g, null, 0.003);
        this.tone(f * 4, t, 0.09, 'sine', 0.05, g, null, 0.002);
      }
      // airy pad on bar starts
      if (b === 0) {
        [0, 3, 7].forEach((iv, i) => this.tone(mf(root + iv + (i ? 0 : 12)), t, menu ? 2.4 : 1.6, 'sine', 0.05, g, null, 0.4));
      }
    },
  };
  OT.Audio = Audio;
})();
