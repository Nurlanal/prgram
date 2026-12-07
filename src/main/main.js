'use strict';
/**
 * İşPOS – Electron əsas prosesi.
 * Electron 22.x seçilib: Windows 7 / 8 / 8.1 dəstəkləyən son Electron versiyasıdır
 * (Electron 23+ Windows 7/8-i dəstəkləmir).
 */
const { app, BrowserWindow, ipcMain, dialog, Menu, shell, globalShortcut } = require('electron');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Unicode olmayan, sabit məlumat qovluğu: %APPDATA%\IsPOS
app.setPath('userData', process.env.ISPOS_DATA_DIR || path.join(app.getPath('appData'), 'IsPOS'));
if (process.platform === 'win32') app.setAppUserModelId('az.ispos.app');
// Tarix sahələri və sistem dialoqları Azərbaycan dilində
app.commandLine.appendSwitch('lang', 'az');

const { Database } = require('./db/database');
const { migrate } = require('./db/schema');
const { seed } = require('./services/seed');
const { createApi, anyOf } = require('./api');
const settingsSvc = require('./services/settings');
const salesSvc = require('./services/sales');
const ordersSvc = require('./services/orders');
const cashSvc = require('./services/cash');
const { audit, fail, getSetting, setSetting } = require('./services/core');
const backup = require('./backup');
const printing = require('./printing');
const receipt = require('../shared/receipt');

const ANY = null;
let mainWindow = null;
let db = null;
let api = null;
let backupTimer = null;
const pickedFiles = new Set();

const paths = () => {
  const ud = app.getPath('userData');
  return {
    userData: ud,
    db: path.join(ud, 'ispos.db'),
    backups: path.join(ud, 'backups'),
    images: path.join(ud, 'images'),
    logs: path.join(ud, 'logs')
  };
};

function logError(err) {
  try {
    const p = paths();
    fs.mkdirSync(p.logs, { recursive: true });
    fs.appendFileSync(path.join(p.logs, 'error.log'), `[${new Date().toISOString()}] ${err && err.stack ? err.stack : err}\n`);
  } catch (_) { /* ignore */ }
}
process.on('uncaughtException', logError);
process.on('unhandledRejection', logError);

/* ------------------------------------------------------------------ */
/* Backup                                                             */
/* ------------------------------------------------------------------ */
function doAutoBackup(tag = 'auto') {
  if (!db) return null;
  try {
    const keep = Number(getSetting(db, 'backup_keep', 30)) || 30;
    const file = backup.createBackup(db, paths().backups, tag, keep);
    const extra = getSetting(db, 'backup_extra_dir', '');
    if (extra) {
      try {
        fs.mkdirSync(extra, { recursive: true });
        fs.copyFileSync(file, path.join(extra, path.basename(file)));
      } catch (e) { logError(e); }
    }
    setSetting(db, 'last_auto_backup', Date.now());
    return file;
  } catch (e) {
    logError(e);
    return null;
  }
}

function scheduleBackups() {
  if (backupTimer) clearInterval(backupTimer);
  const check = () => {
    if (!db || !getSetting(db, 'backup_auto', true)) return;
    const hours = Number(getSetting(db, 'backup_interval_hours', 4)) || 4;
    const last = Number(getSetting(db, 'last_auto_backup', 0)) || 0;
    if (Date.now() - last >= hours * 3600 * 1000) doAutoBackup('auto');
  };
  check();
  backupTimer = setInterval(check, 10 * 60 * 1000);
}

/* ------------------------------------------------------------------ */
/* Verilənlər bazası                                                  */
/* ------------------------------------------------------------------ */
async function openDatabase() {
  const p = paths();
  fs.mkdirSync(p.userData, { recursive: true });
  fs.mkdirSync(p.images, { recursive: true });
  try {
    db = await Database.open(p.db);
    db.get('SELECT 1');
  } catch (e) {
    // Fayl zədələnibsə: zədəli faylı saxla, ən son backup-dan bərpa et
    logError(e);
    const broken = p.db + '.broken-' + Date.now();
    try { fs.renameSync(p.db, broken); } catch (_) { /* ignore */ }
    const last = backup.listBackups(p.backups)[0];
    if (last) await backup.restoreFile(last.path, p.db, p.backups);
    db = await Database.open(p.db);
    dialog.showErrorBox('İşPOS', 'Verilənlər bazası zədələnmişdi və ' + (last ? 'son ehtiyat nüsxədən (' + last.name + ') bərpa edildi.' : 'yenidən yaradıldı.') + '\nZədəli fayl saxlanıldı: ' + broken);
  }
  migrate(db);
  seed(db);
  api = createApi(db, electronRoutes());
}

/* ------------------------------------------------------------------ */
/* Electron-a məxsus API marşrutları                                   */
/* ------------------------------------------------------------------ */
function settingsOf(ctx) { return settingsSvc.getAll(ctx); }

async function printReceiptHtml(ctx, html, kind, extra = {}) {
  const s = settingsOf(ctx);
  const width = kind === 'kitchen' ? s.kitchen_width : s.receipt_width;
  const printer = kind === 'kitchen' ? (s.kitchen_printer || s.receipt_printer) : (width === 'A4' ? (s.a4_printer || s.receipt_printer) : s.receipt_printer);
  await printing.printHtml(html, { printer, width, copies: extra.copies || 1 });
  return true;
}

function saveDialog(title, defaultName, filters) {
  return dialog.showSaveDialog(mainWindow, { title, defaultPath: path.join(app.getPath('documents'), defaultName), filters });
}

function electronRoutes() {
  return {
    'app:info': [ANY, () => ({
      version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node,
      os: `${os.type()} ${os.release()} (${process.arch})`, paths: paths()
    })],
    'app:fullscreen': [ANY, () => { mainWindow.setFullScreen(!mainWindow.isFullScreen()); return mainWindow.isFullScreen(); }],
    'app:quit': [ANY, () => { setTimeout(() => app.quit(), 50); return true; }],

    'printers:list': [ANY, () => printing.listPrinters(mainWindow)],
    'print:sale': [anyOf('sales', 'reports', 'print'), async (ctx, a) => {
      const sale = salesSvc.getSale(ctx, a.id);
      const s = settingsOf(ctx);
      const copies = a.copy ? 1 : (Number(s.receipt_copies) || 1);
      await printReceiptHtml(ctx, receipt.saleReceipt(sale, s, { copy: !!a.copy }), 'receipt', { copies });
      if (a.copy) audit(ctx, 'Qəbz təkrar çap edildi', sale.receipt_no);
      return true;
    }],
    'print:tableBill': [anyOf('sales', 'tables.operate'), async (ctx, a) => {
      const bill = salesSvc.previewTableBill(ctx, a.id);
      await printReceiptHtml(ctx, receipt.tableBill(bill, settingsOf(ctx)), 'receipt');
      return bill;
    }],
    'print:kitchen': ['orders', async (ctx, a) => {
      const r = ordersSvc.markSentToKitchen(ctx, { order_id: a.order_id, all: !!a.all });
      const s = settingsOf(ctx);
      const html = receipt.kitchenTicket({
        order_no: r.order.order_no, table_name: r.order.table_name, customer: r.order.customer, note: r.order.note,
        user_name: ctx.user.full_name, lines: r.lines, time: Date.now()
      }, s);
      let printed = true; let error = null;
      try { await printReceiptHtml(ctx, html, 'kitchen'); } catch (e) { printed = false; error = e.message; }
      return { order: r.order, lines: r.lines, printed, error };
    }],
    'print:shift': [anyOf('cash', 'reports'), async (ctx, a) => {
      const sum = cashSvc.shiftSummary(ctx, a.id);
      await printReceiptHtml(ctx, receipt.shiftReport(sum, settingsOf(ctx)), 'receipt');
      return true;
    }],
    'print:html': [anyOf('print', 'reports', 'stock.view', 'cash', 'sales'), async (ctx, a) => {
      if (!a.html || typeof a.html !== 'string') fail('Çap üçün sənəd yoxdur');
      await printing.printHtml(a.html, {
        printer: a.printer || settingsOf(ctx).a4_printer || undefined, width: a.width || 'A4', copies: a.copies, color: a.color !== false,
        landscape: !!a.landscape, silent: a.silent !== false, pageSize: a.pageSize,
        margins: a.margins === 'none' ? { marginType: 'none' } : a.margins === 'printable' ? { marginType: 'printableArea' } : undefined
      });
      return true;
    }],
    'print:test': ['settings', async (ctx, a) => {
      const s = settingsOf(ctx);
      const html = receipt.page(a.width || '80', `<h1>${receipt.esc(s.business_name)}</h1><div class="c">TEST ÇAPI</div><div class="hr"></div>
        <div class="c">Printer: ${receipt.esc(a.printer || 'Sistem default')}</div><div class="c">En: ${receipt.esc(a.width || '80')} ${a.width === 'A4' ? '' : 'mm'}</div>
        <div class="c">${receipt.dt(Date.now())}</div><div class="hr"></div><div class="c">Azərbaycan hərfləri: Əə Öö Üü Ğğ Iı İi Şş Çç</div>`, 'Test');
      await printing.printHtml(html, { printer: a.printer || undefined, width: a.width || '80' });
      return true;
    }],

    'files:pick': [anyOf('print', 'stock.manage', 'settings', 'backup'), async (ctx, a) => {
      const filters = a.kind === 'print'
        ? [{ name: 'PDF və şəkillər', extensions: ['pdf', 'jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'] }, { name: 'Bütün fayllar', extensions: ['*'] }]
        : a.kind === 'image' ? [{ name: 'Şəkillər', extensions: ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'] }]
          : [{ name: 'Bütün fayllar', extensions: ['*'] }];
      const r = await dialog.showOpenDialog(mainWindow, { title: a.title || 'Fayl seçin', properties: ['openFile'], filters });
      if (r.canceled || !r.filePaths.length) return null;
      const fp = r.filePaths[0];
      pickedFiles.add(fp);
      const st = fs.statSync(fp);
      return { path: fp, name: path.basename(fp), size: st.size, ext: path.extname(fp).slice(1).toLowerCase() };
    }],
    'files:read': ['print', async (ctx, a) => {
      if (!pickedFiles.has(a.path)) fail('Fayla giriş icazəsi yoxdur');
      const st = fs.statSync(a.path);
      if (st.size > 200 * 1024 * 1024) fail('Fayl çox böyükdür (maksimum 200 MB)');
      return new Uint8Array(fs.readFileSync(a.path));
    }],
    'folders:pick': [anyOf('settings', 'backup'), async () => {
      const r = await dialog.showOpenDialog(mainWindow, { title: 'Qovluq seçin', properties: ['openDirectory', 'createDirectory'] });
      return r.canceled ? null : r.filePaths[0];
    }],
    'images:pick': ['stock.manage', async () => {
      const r = await dialog.showOpenDialog(mainWindow, { title: 'Məhsul şəkli', properties: ['openFile'], filters: [{ name: 'Şəkillər', extensions: ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'] }] });
      if (r.canceled || !r.filePaths.length) return null;
      const src = r.filePaths[0];
      if (fs.statSync(src).size > 10 * 1024 * 1024) fail('Şəkil çox böyükdür (maksimum 10 MB)');
      const name = `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${path.extname(src).toLowerCase()}`;
      fs.copyFileSync(src, path.join(paths().images, name));
      return name;
    }],
    'images:base': [ANY, () => {
      const p = paths().images.replace(/\\/g, '/');
      return 'file:///' + p.replace(/^\/+/, '') + '/';
    }],

    'export:excel': [anyOf('reports', 'stock.view', 'sales', 'audit', 'print'), async (ctx, a) => {
      const XLSX = require('xlsx');
      const r = await saveDialog('Excel faylı kimi saxla', (a.filename || 'hesabat') + '.xlsx', [{ name: 'Excel', extensions: ['xlsx'] }]);
      if (r.canceled || !r.filePath) return null;
      const wb = XLSX.utils.book_new();
      for (const sh of a.sheets || []) {
        const ws = XLSX.utils.aoa_to_sheet(sh.rows || []);
        const cols = [];
        (sh.rows || []).forEach(row => row.forEach((v, i) => {
          const len = String(v === null || v === undefined ? '' : v).length;
          cols[i] = Math.min(60, Math.max(cols[i] || 8, len + 2));
        }));
        ws['!cols'] = cols.map(w => ({ wch: w }));
        XLSX.utils.book_append_sheet(wb, ws, String(sh.name || 'Səhifə').slice(0, 31).replace(/[\\/?*[\]:]/g, ' '));
      }
      XLSX.writeFile(wb, r.filePath);
      audit(ctx, 'Excel ixracı', path.basename(r.filePath));
      return r.filePath;
    }],
    'export:pdf': [anyOf('reports', 'stock.view', 'sales', 'cash', 'audit', 'print'), async (ctx, a) => {
      const r = await saveDialog('PDF kimi saxla', (a.filename || 'hesabat') + '.pdf', [{ name: 'PDF', extensions: ['pdf'] }]);
      if (r.canceled || !r.filePath) return null;
      const data = await printing.htmlToPdf(a.html, { landscape: !!a.landscape });
      fs.writeFileSync(r.filePath, data);
      audit(ctx, 'PDF ixracı', path.basename(r.filePath));
      return r.filePath;
    }],
    'files:open': [ANY, async (ctx, a) => { if (a.path && fs.existsSync(a.path)) await shell.openPath(a.path); return true; }],
    'files:showDir': [ANY, (ctx, a) => { if (a.path) shell.showItemInFolder(a.path); return true; }],

    'backup:list': ['backup', () => ({ dir: paths().backups, items: backup.listBackups(paths().backups), last_auto: getSetting(db, 'last_auto_backup', 0) })],
    'backup:create': ['backup', (ctx) => {
      const f = backup.createBackup(db, paths().backups, 'manual');
      audit(ctx, 'Ehtiyat nüsxə yaradıldı', path.basename(f));
      return f;
    }],
    'backup:export': ['backup', async (ctx) => {
      const r = await saveDialog('Ehtiyat nüsxəni saxla', `ispos-backup-${backup.stamp().slice(0, 15)}.db`, [{ name: 'İşPOS bazası', extensions: ['db'] }]);
      if (r.canceled || !r.filePath) return null;
      backup.exportTo(db, r.filePath);
      audit(ctx, 'Ehtiyat nüsxə ixrac edildi', r.filePath);
      return r.filePath;
    }],
    'backup:restore': ['backup', async (ctx, a) => {
      let src = a.path;
      if (!src) {
        const r = await dialog.showOpenDialog(mainWindow, { title: 'Bərpa üçün ehtiyat nüsxə seçin', properties: ['openFile'], filters: [{ name: 'İşPOS bazası', extensions: ['db', 'sqlite', 'bak'] }, { name: 'Bütün fayllar', extensions: ['*'] }] });
        if (r.canceled || !r.filePaths.length) return null;
        src = r.filePaths[0];
      } else if (!src.startsWith(paths().backups)) fail('Yanlış fayl');
      // Əvvəlcə faylı yoxla – bazanı bağlamadan
      await Database.validate(fs.readFileSync(src), require('./db/schema').REQUIRED_TABLES);
      const who = ctx.user.username;
      db.close();
      try {
        await backup.restoreFile(src, paths().db, paths().backups);
      } finally {
        await openDatabase();
      }
      audit({ db, user: { username: who } }, 'Bazanın bərpası', path.basename(src));
      setTimeout(() => { if (mainWindow) mainWindow.webContents.reload(); }, 300);
      return true;
    }],
    'backup:openDir': ['backup', () => { fs.mkdirSync(paths().backups, { recursive: true }); shell.openPath(paths().backups); return true; }],
    'backup:reschedule': ['backup', () => { scheduleBackups(); return true; }]
  };
}

/* ------------------------------------------------------------------ */
/* Pəncərə                                                            */
/* ------------------------------------------------------------------ */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366, height: 768, minWidth: 1024, minHeight: 640,
    show: false, backgroundColor: '#1b1464', title: 'İşPOS',
    icon: path.join(__dirname, '../../build/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '../preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false
    }
  });
  Menu.setApplicationMenu(null);
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  mainWindow.once('ready-to-show', () => { mainWindow.maximize(); mainWindow.show(); });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  mainWindow.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { mainWindow.setFullScreen(!mainWindow.isFullScreen()); e.preventDefault(); }
    if (input.key === 'F12' && input.control && input.shift) mainWindow.webContents.toggleDevTools();
    if ((input.key === 'r' || input.key === 'R') && input.control) e.preventDefault();
  });
  mainWindow.on('close', (e) => {
    if (app.isQuitting) return;
    const active = db ? db.value("SELECT COUNT(*) FROM table_sessions WHERE status IN ('running','paused','stopped')") : 0;
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'question', buttons: ['Bəli, çıx', 'Xeyr'], defaultId: 1, cancelId: 1, title: 'İşPOS',
      message: 'Proqramdan çıxmaq istəyirsiniz?',
      detail: active ? `${active} aktiv masa var. Vaxt hesablanması davam edəcək – proqramı yenidən açdıqda masalar olduğu kimi qalacaq.` : 'Bütün məlumatlar saxlanılıb.'
    });
    if (choice !== 0) e.preventDefault();
    else app.isQuitting = true;
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

ipcMain.handle('api', async (event, name, args) => {
  try {
    if (!api) throw new Error('Baza hazır deyil');
    const data = await api.call(String(name), args);
    return { ok: true, data };
  } catch (e) {
    if (!e.userMessage) logError(e);
    return { ok: false, error: e.userMessage ? e.message : 'Gözlənilməz xəta: ' + e.message, code: e.code || 'ERROR' };
  }
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  });
  // Köhnə video kartlarında (Windows 7) ağ ekran problemlərinin qarşısını almaq üçün
  if (process.argv.includes('--disable-gpu') || process.env.ISPOS_DISABLE_GPU) app.disableHardwareAcceleration();

  app.whenReady().then(async () => {
    try {
      await openDatabase();
    } catch (e) {
      logError(e);
      dialog.showErrorBox('İşPOS', 'Verilənlər bazası açıla bilmədi:\n' + e.message);
      app.exit(1);
      return;
    }
    printing.cleanupTmp();
    scheduleBackups();
    createWindow();
  });

  app.on('before-quit', () => { app.isQuitting = true; });
  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (backupTimer) clearInterval(backupTimer);
    if (db) {
      try {
        if (getSetting(db, 'backup_auto', true)) backup.createBackup(db, paths().backups, 'exit', 10);
      } catch (e) { logError(e); }
      try { db.close(); } catch (e) { logError(e); }
      db = null;
    }
  });
  app.on('window-all-closed', () => app.quit());
}
