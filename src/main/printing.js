'use strict';
/**
 * Windows printerləri ilə iş: printer siyahısı, HTML çapı (termal 58/80 mm və A4), PDF ixracı.
 * Çap gizli pəncərədə aparılır, ona görə istifadəçi interfeysi bloklanmır.
 */
const { BrowserWindow, app } = require('electron');
const fs = require('fs');
const path = require('path');

let queue = Promise.resolve();

function tmpFile(ext) {
  const dir = path.join(app.getPath('userData'), 'tmp');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `print-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
}

function cleanupTmp() {
  const dir = path.join(app.getPath('userData'), 'tmp');
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) {
    try {
      const p = path.join(dir, f);
      if (Date.now() - fs.statSync(p).mtimeMs > 3600 * 1000) fs.unlinkSync(p);
    } catch (_) { /* ignore */ }
  }
}

async function listPrinters(win) {
  const wc = win && !win.isDestroyed() ? win.webContents : null;
  if (!wc) return [];
  const list = wc.getPrintersAsync ? await wc.getPrintersAsync() : wc.getPrinters();
  return list.map(p => ({ name: p.name, displayName: p.displayName || p.name, isDefault: !!p.isDefault, description: p.description || '' }));
}

async function loadHidden(html, widthPx) {
  const file = tmpFile('html');
  fs.writeFileSync(file, html, 'utf8');
  const win = new BrowserWindow({
    show: false, width: widthPx, height: 900,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  await win.loadFile(file);
  // şəkillərin yüklənməsini gözlə
  await win.webContents.executeJavaScript(`Promise.all(Array.from(document.images).map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => document.body.scrollHeight)`);
  return { win, file };
}

/**
 * HTML sənədi çap edir.
 * opts: { printer, width: '58'|'80'|'A4', copies, color, landscape, silent, pageSize }
 */
function printHtml(html, opts = {}) {
  const job = queue.then(() => doPrint(html, opts));
  queue = job.catch(() => {});
  return job;
}

async function doPrint(html, opts) {
  const width = opts.width || 'A4';
  const widthPx = width === '58' ? 220 : width === '80' ? 302 : 794;
  const { win, file } = await loadHidden(html, widthPx);
  try {
    const options = {
      silent: opts.silent !== false,
      printBackground: true,
      color: opts.color !== false,
      copies: Math.max(1, Number(opts.copies) || 1),
      landscape: !!opts.landscape,
      margins: opts.margins || { marginType: width === 'A4' ? 'default' : 'none' }
    };
    if (opts.printer) options.deviceName = opts.printer;
    if (width === '58' || width === '80') {
      const hPx = await win.webContents.executeJavaScript('Math.ceil(document.documentElement.scrollHeight)');
      const micronsPerPx = 25400 / 96;
      options.pageSize = { width: (width === '58' ? 58 : 80) * 1000, height: Math.max(50000, Math.ceil(hPx * micronsPerPx) + 8000) };
    } else {
      options.pageSize = opts.pageSize || 'A4';
    }
    await new Promise((resolve, reject) => {
      win.webContents.print(options, (success, reason) => {
        if (success) return resolve(true);
        let msg;
        if (reason === 'cancelled' || reason === 'Print job canceled') msg = 'Çap ləğv edildi';
        else if (/enumerate printers|no printers/i.test(reason || '')) msg = 'Sistemdə printer tapılmadı. Windows-da printer quraşdırın və Parametrlər → Printerlər bölməsində seçin';
        else if (/deviceName/i.test(reason || '')) msg = `"${opts.printer}" printeri tapılmadı. Parametrlər → Printerlər bölməsində printeri yenidən seçin`;
        else msg = 'Çap alınmadı: ' + (reason || 'printer cavab vermir') + '. Printerin qoşulduğunu yoxlayın';
        const err = new Error(msg);
        err.userMessage = true;
        reject(err);
      });
    });
    return true;
  } finally {
    setTimeout(() => {
      try { if (!win.isDestroyed()) win.destroy(); } catch (_) { /* ignore */ }
      try { fs.unlinkSync(file); } catch (_) { /* ignore */ }
    }, 1500);
  }
}

/** HTML-i PDF-ə çevirir və bayt massivi qaytarır */
async function htmlToPdf(html, { landscape } = {}) {
  const { win, file } = await loadHidden(html, landscape ? 1123 : 794);
  try {
    return await win.webContents.printToPDF({
      landscape: !!landscape, printBackground: true, pageSize: 'A4',
      margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 }
    });
  } finally {
    try { win.destroy(); } catch (_) { /* ignore */ }
    try { fs.unlinkSync(file); } catch (_) { /* ignore */ }
  }
}

module.exports = { listPrinters, printHtml, htmlToPdf, cleanupTmp };
