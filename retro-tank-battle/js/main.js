/*
 * Retro Tank Battle — giriş nöqtəsi: başlanğıc, Capacitor (Android) inteqrasiyası və əsas oyun dövrü.
 * Dövr requestAnimationFrame ilə işləyir; fizika sabit addımla (delta time akkumulyatoru) yenilənir.
 */
(function () {
  'use strict';
  const RTB = window.RTB;
  const C = RTB.C;

  // ---- Android (Capacitor) inteqrasiyası ----
  const Cap = window.Capacitor;
  RTB.native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  RTB.exitApp = function () {
    const App = Cap && Cap.Plugins && Cap.Plugins.App;
    if (App && App.exitApp) App.exitApp();
  };

  function setupNative() {
    if (!RTB.native) return;
    const App = Cap.Plugins && Cap.Plugins.App;
    if (App && App.addListener) {
      // Geri düyməsi tətbiqi birbaşa bağlamır: oyunda fasilə, menyuda təsdiq soruşur
      App.addListener('backButton', () => RTB.UI.back());
      App.addListener('pause', () => { if (RTB.UI.current === 'game') RTB.UI.pause(); RTB.Audio.suspend(); });
      App.addListener('resume', () => RTB.Audio.resume());
    }
  }

  // ---- Menyu başlığındakı kiçik animasiyalı tank ----
  let titleCtx = null;
  function drawTitle(time) {
    if (!titleCtx) {
      const cv = document.getElementById('title-tank');
      titleCtx = cv.getContext('2d');
      titleCtx.imageSmoothingEnabled = false;
    }
    const ctx = titleCtx;
    ctx.clearRect(0, 0, 64, 16);
    const x = ((time * 18) % 96) - 16;
    const S = RTB.Sprites;
    ctx.drawImage(S.tankBody('player', 'p1', 1, Math.floor(time * 8) % 2), Math.round(x), 0);
    ctx.drawImage(S.rotate(S.tankTurret('player', 'p1'), 1), Math.round(x), 0);
    const bx = Math.round(x + 18 + (time * 60) % 40);
    if (bx < 64 && Math.floor(time * 3) % 2) { ctx.fillStyle = '#fff2a0'; ctx.fillRect(bx, 7, 3, 2); }
    const ex = 64 - Math.round(((time * 10) % 80));
    ctx.drawImage(S.tankBody('basic', 'silver', 3, Math.floor(time * 6) % 2), ex, 0);
    ctx.drawImage(S.rotate(S.tankTurret('basic', 'silver'), 3), ex, 0);
  }

  // ---- Əsas dövr ----
  let last = performance.now(), acc = 0, frames = 0, fpsT = 0, fps = 0, prevFire = false;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;          // fon rejimindən qayıdanda böyük sıçrayış olmasın
    if (dt < 0) dt = 0;
    const time = now / 1000;
    frames++; fpsT += dt;
    if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }

    RTB.Input.pollGamepads();
    const UI = RTB.UI;
    try {
      if (UI.game && (UI.current === 'game' || UI.current === 'pause')) {
        const g = UI.game;
        if (UI.current === 'game') {
          // Nəticə və giriş ekranlarını atəş düyməsi ilə keçmək
          const fire = RTB.Input.get(0).fire || (g.mode === 2 && RTB.Input.get(1).fire);
          if (fire && !prevFire && (g.state === 'tally')) g.skip();
          prevFire = fire;
          acc += dt;
          let steps = 0;
          while (acc >= C.STEP && steps < 8) { g.update(C.STEP); acc -= C.STEP; steps++; }
          if (steps >= 8) acc = 0;
        }
        if (UI.game) RTB.Render.drawGame(UI.ctx, UI.game, time, RTB.Settings.showFps ? fps : 0);
      } else {
        acc = 0;
        if (UI.current === 'menu') drawTitle(time);
        if (UI.current === 'editor') RTB.Editor.render(time);
      }
    } catch (e) {
      console.error('Oyun dövründə xəta:', e);
    }
  }

  function start() {
    RTB.Sprites.init();
    RTB.UI.init();
    setupNative();
    // Səhv mətnləri konsolda görünsün
    window.addEventListener('error', (e) => console.error('Xəta:', e.message, e.filename + ':' + e.lineno));
    requestAnimationFrame(frame);
    RTB.ready = true;
  }

  // Şrift yüklənəndən sonra başla (yüklənməsə də 1.5 san sonra davam et)
  let started = false;
  const go = () => { if (!started) { started = true; start(); } };
  if (document.fonts && document.fonts.load) {
    document.fonts.load('20px RTBPixel').then(go, go);
    setTimeout(go, 1500);
  } else go();
})();
