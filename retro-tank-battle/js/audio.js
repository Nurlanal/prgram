/*
 * Retro Tank Battle — Web Audio API ilə sintez edilən 8-bit səslər.
 * Heç bir səs faylı yoxdur, hamısı real vaxtda yaradılır (internetsiz işləyir).
 */
(function () {
  'use strict';
  const RTB = window.RTB;

  let ctx = null, master = null, noiseBuf = null;
  let engine = null;

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      applyVolume();
      // Ağ küy buferi (partlayışlar üçün)
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { console.warn('Audio başlamadı', e); ctx = null; return false; }
  }

  function applyVolume() {
    if (!master) return;
    const v = RTB.Settings.sound ? RTB.Settings.volume * 0.5 : 0;
    master.gain.setValueAtTime(v, ctx.currentTime);
  }

  /** Brauzerlər səsi istifadəçi toxunuşundan sonra açır. */
  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function ready() { return ctx && RTB.Settings.sound && ctx.state === 'running'; }

  function tone(type, f0, f1, dur, vol, delay) {
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq, delay, sweepTo) {
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  function melody(notes, type, step, vol) {
    notes.forEach((n, i) => { if (n) tone(type || 'square', n, n, step * 0.9, vol || 0.18, i * step); });
  }

  const SFX = {
    shoot() { tone('square', 880, 220, 0.09, 0.16); noise(0.06, 0.12, 3000); },
    shootEnemy() { tone('square', 520, 160, 0.08, 0.07); },
    explode() { noise(0.6, 0.55, 1800, 0, 80); tone('sawtooth', 120, 30, 0.5, 0.25); },
    explodeSmall() { noise(0.18, 0.25, 2200, 0, 300); },
    brick() { noise(0.1, 0.22, 1200, 0, 400); },
    steel() { tone('square', 1400, 1200, 0.05, 0.1); tone('triangle', 2200, 2000, 0.06, 0.08); },
    armorHit() { tone('square', 300, 600, 0.08, 0.15); tone('square', 600, 900, 0.06, 0.1, 0.05); },
    bonusAppear() { melody([660, 880, 660, 880], 'triangle', 0.06, 0.15); },
    bonus() { melody([523, 659, 784, 1047, 1319], 'square', 0.055, 0.16); },
    life() { melody([784, 988, 1175, 1568, 1175, 1568], 'square', 0.07, 0.17); },
    freeze() { tone('triangle', 1800, 400, 0.4, 0.18); },
    start() { melody([392, 523, 659, 784, 0, 659, 784, 1047], 'square', 0.11, 0.17); },
    levelUp() { melody([523, 659, 784, 1047, 784, 1047, 1319, 1568], 'square', 0.09, 0.18); },
    gameOver() { melody([523, 494, 466, 440, 392, 330, 262, 196], 'triangle', 0.16, 0.25); },
    pause() { melody([880, 0, 660], 'square', 0.07, 0.15); },
    click() { tone('square', 660, 660, 0.04, 0.1); },
    tally() { tone('square', 1200, 1200, 0.03, 0.08); }
  };

  /** Tank mühərriki: davamlı aşağı tezlikli səs, hərəkət edəndə yüksəlir. */
  function setEngine(state) { // 'off' | 'idle' | 'move'
    if (!ctx) return;
    if (!engine) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator();
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square';
      o.frequency.value = 45; o2.frequency.value = 22;
      f.type = 'lowpass'; f.frequency.value = 300;
      g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(master);
      o.start(); o2.start();
      engine = { o, o2, g, state: 'off' };
    }
    if (engine.state === state) return;
    engine.state = state;
    const t = ctx.currentTime;
    const vol = state === 'move' ? 0.07 : state === 'idle' ? 0.03 : 0;
    const fr = state === 'move' ? 70 : 42;
    engine.g.gain.setTargetAtTime(vol, t, 0.05);
    engine.o.frequency.setTargetAtTime(fr, t, 0.1);
    engine.o2.frequency.setTargetAtTime(fr / 2, t, 0.1);
  }

  RTB.Audio = {
    unlock, applyVolume, setEngine,
    play(name) {
      if (!ready() || !SFX[name]) return;
      try { SFX[name](); } catch (e) { console.warn('Səs xətası', name, e); }
    },
    toggle() {
      RTB.Settings.sound = !RTB.Settings.sound;
      RTB.saveSettings();
      unlock();
      applyVolume();
      return RTB.Settings.sound;
    },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  };
})();
