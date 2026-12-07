/* Orb Temple - bootstrap, main loop and touch input */
(function () {
  'use strict';
  const OT = globalThis.OT;
  const UI = OT.UI;

  OT.Save.load();
  const st = OT.Save.data.settings;
  OT.lang = st.lang || OT.detectLang();
  OT.Audio.musicOn = st.music;
  OT.Audio.sfxOn = st.sfx;

  const canvas = document.getElementById('game');
  const renderer = new OT.Renderer(canvas);
  OT.renderer = renderer;
  renderer.resize();
  UI.init();

  let resizeT = 0;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => renderer.resize(), 120); });

  // ---------------------------------------------------------------- input
  const ptr = { id: null, swap: false, sx: 0, sy: 0, moved: false };
  const FROG_TAP_R = 58;
  canvas.addEventListener('pointerdown', (e) => {
    OT.Audio.unlock();
    if (!UI.inGame() || ptr.id !== null) return;
    const g = UI.game;
    if (g.paused || g.state !== 'play') return;
    ptr.id = e.pointerId; ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.moved = false;
    const w = renderer.toWorld(e.clientX, e.clientY);
    ptr.swap = Math.hypot(w.x - OT.CX, w.y - OT.CY) < FROG_TAP_R;
    if (!ptr.swap) g.aimAt(w.x, w.y);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== ptr.id) return;
    const g = UI.game;
    if (Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy) > 14) ptr.moved = true;
    if (ptr.swap && !ptr.moved) return;
    ptr.swap = false;
    const w = renderer.toWorld(e.clientX, e.clientY);
    if (Math.hypot(w.x - OT.CX, w.y - OT.CY) > 20) g.aimAt(w.x, w.y);
  });
  const up = (e, cancel) => {
    if (e.pointerId !== ptr.id) return;
    ptr.id = null;
    const g = UI.game;
    if (cancel || !UI.inGame()) return;
    if (ptr.swap && !ptr.moved) g.swap();
    else g.fire();
  };
  canvas.addEventListener('pointerup', (e) => up(e, false));
  canvas.addEventListener('pointercancel', (e) => up(e, true));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // keyboard (desktop testing / Android hardware keys)
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Backspace') { UI.back(); e.preventDefault(); }
    else if (e.key === ' ' && UI.inGame()) UI.game.swap();
  });

  // Android back button and lifecycle (called from MainActivity)
  window.onAndroidBack = () => { UI.back(); return true; };
  window.onAndroidPause = () => { if (UI.inGame()) UI.pause(); OT.Save.save(); OT.Audio.suspend(); };
  window.onAndroidResume = () => { OT.Audio.resume(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.onAndroidPause(); else window.onAndroidResume();
  });

  // ---------------------------------------------------------------- loop
  let last = performance.now();
  let playAcc = 0;
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;       // clamp after stalls
    if (dt < 0) dt = 0;
    const g = UI.activeGame();
    // fixed sub-steps for stable physics at any refresh rate
    const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < steps; i++) g.update(dt / steps);
    if (UI.inGame() && !UI.game.paused) {
      playAcc += dt;
      if (playAcc >= 1) { OT.Save.data.stats.playTime += Math.floor(playAcc); playAcc -= Math.floor(playAcc); }
    }
    UI.updateHud(dt);
    renderer.draw(g);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setInterval(() => { if (UI.inGame()) OT.Save.save(); }, 15000);

  OT.debug = { UI, renderer };
})();
