// Veb demonu telefon ölçüsündə açır, düymələri və sürüşdürmələri real toxunuşla sınayır.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = (process.env.D || path.resolve(__dirname, '../../build/demo')), out = process.argv[2];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data:; img-src 'self' data: blob:; worker-src 'self' blob:";
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 270, height: 480 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  const errs = [], ext = []; p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200))); p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  p.on('request', q => { if (!/^(http:\/\/localhost|blob:|data:)/.test(q.url())) ext.push(q.url()); });
  const t0 = Date.now(); await p.goto('http://localhost:' + srv.address().port + (process.env.Q || '')); await p.waitForSelector('#load', { state: 'detached', timeout: 40000 }); console.log('yükləndi', Date.now() - t0, 'ms');
  const cdp = await p.context().newCDPSession(p), wait = ms => p.waitForTimeout(ms), k = 480 / 1280;
  const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x * k, y: y * k }] }); await wait(120); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(700); };
  const swipe = async (dx, dy) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 135, y: 250 }] }); for (let i = 1; i < 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 135 + dx * i, y: 250 + dy * i }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const shot = n => p.screenshot({ path: `${out}/w_${n}.png` });
  await wait(1500); await shot(0); /* demo siyahısı */ await tap(360, 317); await wait(9000); await shot(7); await p.reload(); await p.waitForSelector('#load', { state: 'detached', timeout: 40000 }); await wait(1500); await tap(360, 1146); await wait(700); await shot(8); if (process.env.YENI) { console.log('xətalar:', errs, 'xarici sorğular:', ext); await b.close(); srv.close(); return; } await p.reload(); await p.waitForSelector('#load', { state: 'detached', timeout: 40000 }); await wait(1500); await tap(360, 1146); await wait(500); await shot(0); await tap(226, 1005); await wait(900); await tap(360, 1000); await wait(400); await shot(6); /* Geyim */ await tap(360, 1222); await wait(400); await tap(494, 1005); await tap(430, 873); await wait(600); await shot(1); /* Hava -> Qarlı */ await tap(360, 1122); await wait(400); await tap(360, 790); await wait(600); await shot(7); /* OYNA -> 2. Bakı */ await tap(360, [344, 593, 842][(process.env.LV || 2) - 1]); await wait(5000); await shot(2);
  await swipe(15, 0); await wait(900); await shot(3); await swipe(0, -15); await wait(450); await shot(4); await tap(72, 80); await shot(5);
  console.log('xətalar:', errs, 'xarici sorğular:', ext); await b.close(); srv.close();
});
