// Renders the launcher icon (jade frog idol on a temple medallion) at every Android density.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '../web/index.html'));
  await p.waitForTimeout(300);
  const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [d, px] of Object.entries(sizes)) {
    const data = await p.evaluate((px) => {
      const c = OT.makeCanvas(px, px), g = c.getContext('2d');
      const r = px / 2;
      let gr = g.createRadialGradient(r, r * 0.8, 0, r, r, r);
      gr.addColorStop(0, '#3a5a2a'); gr.addColorStop(1, '#10200c');
      g.beginPath(); g.arc(r, r, r * 0.96, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
      g.lineWidth = px * 0.05; g.strokeStyle = '#e2b24a'; g.stroke();
      const orbs = OT.makeOrbSprites(Math.ceil(px * 0.2));
      [0, 1, 2, 3, 4, 6].forEach((ci, i) => { const a = -Math.PI * 0.85 + i * 0.34, x = r + Math.cos(a) * r * 0.7, y = r + Math.sin(a) * r * 0.7, s = px * 0.2; g.drawImage(orbs[ci].base, x - s / 2, y - s / 2, s, s); g.drawImage(orbs[ci].spec, x - s / 2, y - s / 2, s, s); });
      const f = OT.makeFrogSprite(Math.ceil(px * 0.95));
      g.save(); g.translate(r, r * 1.08); g.rotate(-Math.PI / 2); g.drawImage(f, -px * 0.43, -px * 0.43, px * 0.86, px * 0.86); g.restore();
      return c.toDataURL('image/png');
    }, px);
    const dir = path.resolve(__dirname, '../android/res/mipmap-' + d);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/ic_launcher.png', Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
})();
