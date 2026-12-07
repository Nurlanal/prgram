/*
 * Tətbiq ikonlarını və splash ekranlarını oyunun öz piksel tank spritelarından yaradır.
 * Brauzerdə (Playwright) render edir: assets/icon.png və (varsa) android/ resursları.
 * İstifadə: npm run serve (ayrı terminalda), sonra npm run icons
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const URL = process.env.URL || 'http://localhost:8080/';

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(URL);
  await p.waitForFunction(() => window.RTB && RTB.ready);
  const make = (opts) => p.evaluate((o) => {
    const S = RTB.Sprites;
    const c = document.createElement('canvas');
    c.width = o.w; c.height = o.h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    if (o.bg) {
      const g = x.createRadialGradient(o.w / 2, o.h * 0.35, 0, o.w / 2, o.h / 2, Math.max(o.w, o.h) * 0.7);
      g.addColorStop(0, '#2a1050'); g.addColorStop(1, '#05050c');
      x.fillStyle = g; x.fillRect(0, 0, o.w, o.h);
      // neon şəbəkə
      x.strokeStyle = 'rgba(255,42,109,0.45)'; x.lineWidth = Math.max(1, o.w / 128);
      for (let i = 0; i < 6; i++) { const yy = o.h * (0.72 + i * i * 0.012); x.beginPath(); x.moveTo(0, yy); x.lineTo(o.w, yy); x.stroke(); }
    }
    if (o.border) {
      const bw = Math.max(2, Math.round(o.w / 32));
      x.fillStyle = '#00e5ff'; x.fillRect(0, 0, o.w, bw); x.fillRect(0, o.h - bw, o.w, bw); x.fillRect(0, 0, bw, o.h); x.fillRect(o.w - bw, 0, bw, o.h);
    }
    const size = Math.floor(Math.min(o.w, o.h) * o.tank / 16) * 16 || 16;
    const tx = Math.round((o.w - size) / 2), ty = Math.round((o.h - size) / 2 + (o.title ? -o.h * 0.08 : 0));
    x.drawImage(S.tankIcon('player', 'p1', 0), tx, ty, size, size);
    if (o.title) {
      const sc = Math.max(1, Math.floor(o.w / 200));
      RTB.Text.draw(x, 'RETRO TANK BATTLE', o.w / 2, ty + size + 8 * sc, '#ffd84a', { align: 'center', scale: sc, shadow: '#4a3a00' });
    }
    return c.toDataURL('image/png').split(',')[1];
  }, opts);
  const save = async (file, opts) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await make(opts), 'base64'));
    console.log('  ', path.relative(root, file));
  };
  await save(path.join(root, 'assets/icon.png'), { w: 512, h: 512, bg: true, border: true, tank: 0.7 });
  const res = path.join(root, 'android/app/src/main/res');
  if (fs.existsSync(res)) {
    const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
    for (const [d, k] of Object.entries(dens)) {
      const s = Math.round(48 * k), f = Math.round(108 * k);
      await save(path.join(res, 'mipmap-' + d, 'ic_launcher.png'), { w: s, h: s, bg: true, border: true, tank: 0.7 });
      await save(path.join(res, 'mipmap-' + d, 'ic_launcher_round.png'), { w: s, h: s, bg: true, tank: 0.6 });
      await save(path.join(res, 'mipmap-' + d, 'ic_launcher_foreground.png'), { w: f, h: f, tank: 0.45 });
    }
    // Splash ekranları: şablondakı bütün splash.png fayllarını əvəz et
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
    for (const f of walk(res).filter(f => path.basename(f) === 'splash.png')) {
      const dim = (() => { const buf = fs.readFileSync(f); return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; })();
      await save(f, { w: dim.w, h: dim.h, bg: true, tank: 0.3, title: true });
    }
  }
  await b.close();
})();
