/*
 * Retro Tank Battle — idarəetmə: klaviatura, Gamepad API (2 pult), sensor ekran (multi-touch).
 */
(function () {
  'use strict';
  const RTB = window.RTB;

  const DIR_KEYS_P1 = { KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 };
  const DIR_KEYS_ARROWS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
  const FIRE_P1 = ['Space', 'KeyJ', 'KeyK', 'KeyF'];
  const FIRE_P2 = ['Enter', 'NumpadEnter', 'Numpad0', 'ControlRight', 'ShiftRight'];

  function newState() { return { stack: [], kbFire: new Set(), pad: { dir: -1, fire: false }, touch: { dir: -1, fire: false } }; }

  const listeners = [];
  const Input = {
    mode: 1,
    players: [newState(), newState()],
    gameActive: false,     // oyun gedirkən oxlar/space səhifəni sürüşdürməsin
    padPrev: [{}, {}, {}, {}],
    setMode(n) { this.mode = n; this.reset(); },
    reset() { this.players = [newState(), newState()]; },
    onAction(fn) { listeners.push(fn); },
    emit(a, src) { listeners.forEach(fn => fn(a, src)); },

    /** Oyunçunun cari idarəetmə vəziyyəti: {dir: -1..3, fire: bool} */
    get(i) {
      const p = this.players[i];
      let dir = p.stack.length ? p.stack[p.stack.length - 1] : -1;
      if (dir < 0) dir = p.pad.dir;
      if (dir < 0) dir = p.touch.dir;
      return { dir, fire: p.kbFire.size > 0 || p.pad.fire || p.touch.fire };
    },

    /** Klaviatura düyməsinin hansı oyunçuya aid olduğunu müəyyən edir. */
    mapKey(code) {
      if (code in DIR_KEYS_P1) return { p: 0, dir: DIR_KEYS_P1[code] };
      if (code in DIR_KEYS_ARROWS) return { p: this.mode === 2 ? 1 : 0, dir: DIR_KEYS_ARROWS[code] };
      if (FIRE_P1.includes(code)) return { p: 0, fire: true };
      if (FIRE_P2.includes(code)) return { p: this.mode === 2 ? 1 : 0, fire: true };
      return null;
    },

    keyDown(e) {
      const code = e.code;
      if (code === 'KeyP' || code === 'Pause') { this.emit('pause', 'key'); return; }
      if (code === 'Escape' || code === 'Backspace' && !isTyping(e)) { this.emit('back', 'key'); }
      if (code === 'KeyM' && !isTyping(e)) this.emit('mute', 'key');
      if (!this.gameActive) {
        if (isTyping(e)) return;
        const nav = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' }[code];
        if (nav) { e.preventDefault(); this.emit('nav-' + nav, 'key'); }
        return;
      }
      const m = this.mapKey(code);
      if (!m) return;
      e.preventDefault();
      const p = this.players[m.p];
      if (m.dir !== undefined) {
        const i = p.stack.indexOf(m.dir);
        if (i >= 0) p.stack.splice(i, 1);
        p.stack.push(m.dir);
      } else p.kbFire.add(code);
    },

    keyUp(e) {
      // Rejimdən asılı olmayaraq hər iki oyunçudan təmizlə (rejim dəyişsə ilişməsin)
      const dir = DIR_KEYS_P1[e.code] !== undefined ? DIR_KEYS_P1[e.code] : DIR_KEYS_ARROWS[e.code];
      const isArrow = e.code in DIR_KEYS_ARROWS;
      for (let i = 0; i < 2; i++) {
        const p = this.players[i];
        if (dir !== undefined) {
          // Ox və WASD eyni istiqaməti versə də ayrı saxlanmır — sadəlik üçün digər düymə basılıdırsa saxla
          const other = isArrow ? DIR_KEYS_P1 : DIR_KEYS_ARROWS;
          const stillHeld = Object.keys(other).some(k => other[k] === dir && keysDown.has(k)) && (this.mode === 1);
          if (!stillHeld) { const k = p.stack.indexOf(dir); if (k >= 0) p.stack.splice(k, 1); }
        }
        p.kbFire.delete(e.code);
      }
    },

    /** Gamepad API sorğusu (hər kadrda). */
    pollGamepads() {
      if (!navigator.getGamepads) return;
      let pads;
      try { pads = Array.from(navigator.getGamepads()).filter(Boolean); } catch (e) { return; }
      this.players[0].pad = { dir: -1, fire: false };
      this.players[1].pad = { dir: -1, fire: false };
      pads.slice(0, 2).forEach((gp, idx) => {
        const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
        let dir = -1;
        const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
        if (Math.abs(ax) > 0.45 || Math.abs(ay) > 0.45) dir = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 1 : 3) : (ay > 0 ? 2 : 0);
        if (b(12)) dir = 0; else if (b(13)) dir = 2; else if (b(14)) dir = 3; else if (b(15)) dir = 1;
        const fire = b(0) || b(1) || b(2) || b(3) || b(5) || b(7);
        const target = this.mode === 2 ? idx : 0;
        const st = this.players[target].pad;
        if (st.dir < 0) st.dir = dir;
        st.fire = st.fire || fire;

        // Menyu naviqasiyası və pauza üçün kənar (edge) hadisələri
        const prev = this.padPrev[idx];
        const now = { dir, a: b(0), b: b(1), start: b(9), select: b(8) };
        const t = performance.now();
        if (now.start && !prev.start) this.emit('pause', 'pad');
        if (now.select && !prev.select) this.emit('back', 'pad');
        if (!this.gameActive) {
          if (now.a && !prev.a) this.emit('confirm', 'pad');
          if (now.b && !prev.b) this.emit('back', 'pad');
          if (dir >= 0 && (dir !== prev.dir || t - (prev.rep || 0) > 220)) {
            this.emit('nav-' + ['up', 'right', 'down', 'left'][dir], 'pad');
            now.rep = t;
          } else now.rep = dir >= 0 ? prev.rep : 0;
        }
        this.padPrev[idx] = now;
      });
    },

    /** Sensor idarəetmə: D-pad (sürüşdürmə ilə istiqamət dəyişir), atəş və pauza düymələri. */
    bindTouch(dpad, fireBtn, pauseBtn) {
      const st = () => this.players[0].touch;
      let dpadId = null;
      const arrows = dpad.querySelectorAll('[data-dir]');
      const show = (dir) => arrows.forEach(a => a.classList.toggle('on', +a.dataset.dir === dir));
      const dirFrom = (e) => {
        const r = dpad.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        if (Math.hypot(dx, dy) < r.width * 0.1) return st().dir;
        return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
      };
      dpad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        dpadId = e.pointerId;
        try { dpad.setPointerCapture(e.pointerId); } catch (er) { /* yox */ }
        st().dir = dirFrom(e); show(st().dir);
        RTB.Audio.unlock();
      });
      dpad.addEventListener('pointermove', (e) => {
        if (e.pointerId !== dpadId) return;
        e.preventDefault();
        const d = dirFrom(e);
        if (d !== st().dir) { st().dir = d; show(d); }
      });
      const endDpad = (e) => { if (e.pointerId !== dpadId) return; dpadId = null; st().dir = -1; show(-1); };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => dpad.addEventListener(ev, endDpad));

      const fireIds = new Set();
      fireBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); fireIds.add(e.pointerId);
        try { fireBtn.setPointerCapture(e.pointerId); } catch (er) { /* yox */ }
        st().fire = true; fireBtn.classList.add('on');
      });
      const endFire = (e) => { fireIds.delete(e.pointerId); if (!fireIds.size) { st().fire = false; fireBtn.classList.remove('on'); } };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => fireBtn.addEventListener(ev, endFire));
      pauseBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); this.emit('pause', 'touch'); });
      [dpad, fireBtn, pauseBtn].forEach(el => el.addEventListener('contextmenu', e => e.preventDefault()));
    }
  };

  const keysDown = new Set();
  function isTyping(e) { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); }

  window.addEventListener('keydown', (e) => {
    if (e.repeat && !Input.gameActive) { /* menyuda təkrar naviqasiya icazəlidir */ }
    keysDown.add(e.code);
    RTB.Audio && RTB.Audio.unlock();
    Input.keyDown(e);
  });
  window.addEventListener('keyup', (e) => { keysDown.delete(e.code); Input.keyUp(e); });
  window.addEventListener('blur', () => { keysDown.clear(); Input.reset(); });

  RTB.Input = Input;
})();
