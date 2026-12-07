/*
 * js/font.js-dəki piksel simvollarından assets/fonts/pixel.ttf şrift faylı yaradır.
 * İstifadə: npm run font   (opentype.js tələb olunur — devDependency)
 */
const path = require('path');
const fs = require('fs');
const opentype = require('opentype.js');
const FONT = require('../js/font.js');

const PX = 100;            // 1 piksel = 100 vahid, em = 1000 (10 sətir)
const ADV = FONT.ADV * PX;

function glyphPath(ch) {
  const p = new opentype.Path();
  const rows = FONT.rows(ch);
  rows.forEach((row, r) => {
    // Sətirdəki ardıcıl pikselləri bir düzbucaqlıya birləşdir
    let x = 0;
    while (x < row.length) {
      if (row[x] !== 'X') { x++; continue; }
      let e = x;
      while (e < row.length && row[e] === 'X') e++;
      const top = (9 - r) * PX, bot = (8 - r) * PX; // 8-ci sətrin altı = baza xətti
      p.moveTo(x * PX, bot); p.lineTo(e * PX, bot); p.lineTo(e * PX, top); p.lineTo(x * PX, top); p.close();
      x = e;
    }
  });
  return p;
}

const glyphs = [new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: ADV, path: new opentype.Path() })];
const seen = new Set();
function add(ch, src) {
  const cp = ch.codePointAt(0);
  if (seen.has(cp)) return;
  seen.add(cp);
  glyphs.push(new opentype.Glyph({ name: 'u' + cp.toString(16).toUpperCase(), unicode: cp, advanceWidth: ADV, path: glyphPath(src) }));
}
Object.keys(FONT.glyphs).forEach(ch => add(ch, ch));
// Kiçik hərflər böyük hərf formasında (retro "hamısı böyük" üslub)
Object.keys(FONT.glyphs).forEach(ch => { const lo = ch.toLowerCase(); if (lo !== ch && lo.length === 1 && ch !== 'I' && ch !== 'İ') add(lo, ch); });
Object.keys(FONT.LOWER).forEach(lo => add(lo, FONT.LOWER[lo]));
add(' ', ' ');

const font = new opentype.Font({
  familyName: 'RTBPixel', styleName: 'Regular', unitsPerEm: 1000, ascender: 900, descender: -100, glyphs
});
const out = path.join(__dirname, '..', 'assets', 'fonts', 'pixel.ttf');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(font.toArrayBuffer()));
console.log('Şrift yaradıldı:', out, glyphs.length, 'simvol');
