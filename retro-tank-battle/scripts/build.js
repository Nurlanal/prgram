/*
 * Veb fayllarını Capacitor üçün build/ qovluğuna köçürür (webDir = build).
 * İstifadə: npm run build
 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'build');
const items = ['index.html', 'manifest.json', 'css', 'js', 'assets'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const it of items) {
  fs.cpSync(path.join(root, it), path.join(out, it), { recursive: true });
}
// Yoxlama: index.html-də xarici (internet) keçid olmamalıdır
const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
if (/(src|href)=["']https?:/i.test(html)) { console.error('XƏTA: index.html internet resursuna istinad edir!'); process.exit(1); }
console.log('Build hazırdır:', out);
