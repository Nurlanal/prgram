'use strict';
/** Ehtiyat nüsxə (backup) və bərpa (restore) */
const fs = require('fs');
const path = require('path');
const { Database } = require('./db/database');
const { REQUIRED_TABLES } = require('./db/schema');

let seq = 0;
function stamp(d = new Date()) {
  seq = (seq + 1) % 1000;
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}${p(seq, 3)}`;
}

function listBackups(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => /^ispos-.*\.db$/i.test(f))
    .map(f => {
      const st = fs.statSync(path.join(dir, f));
      return { name: f, path: path.join(dir, f), size: st.size, time: st.mtimeMs };
    })
    .sort((a, b) => (a.name < b.name ? 1 : a.name > b.name ? -1 : 0));
}

function prune(dir, tag, keep) {
  const list = listBackups(dir).filter(b => b.name.includes('-' + tag + '.'));
  for (const b of list.slice(keep)) {
    try { fs.unlinkSync(b.path); } catch (_) { /* ignore */ }
  }
}

/** Bazanın cari vəziyyətini backup qovluğuna yazır, faylın yolunu qaytarır */
function createBackup(db, dir, tag = 'manual', keep = 30) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `ispos-${stamp()}-${tag}.db`);
  const data = db.export();
  fs.writeFileSync(file, data);
  if (tag === 'auto') prune(dir, 'auto', keep);
  return file;
}

/** Bazanı verilmiş fayla ixrac edir (manual backup – istifadəçinin seçdiyi yer) */
function exportTo(db, target) {
  const data = db.export();
  fs.writeFileSync(target, data);
  return target;
}

/**
 * Backup faylından bərpa. Əvvəlcə fayl yoxlanılır, sonra cari baza "pre-restore" kimi saxlanılır.
 * Bazanı bağladıqdan SONRA çağırılmalıdır.
 */
async function restoreFile(src, dbFile, backupDir) {
  const bytes = fs.readFileSync(src);
  await Database.validate(bytes, REQUIRED_TABLES);
  fs.mkdirSync(backupDir, { recursive: true });
  if (fs.existsSync(dbFile)) {
    fs.copyFileSync(dbFile, path.join(backupDir, `ispos-${stamp()}-pre-restore.db`));
  }
  const tmp = dbFile + '.tmp';
  fs.writeFileSync(tmp, bytes);
  try { fs.unlinkSync(dbFile + '.prev'); } catch (_) { /* ignore */ }
  try { fs.renameSync(tmp, dbFile); } catch (e) { fs.writeFileSync(dbFile, bytes); try { fs.unlinkSync(tmp); } catch (_) { /* */ } }
  return true;
}

module.exports = { listBackups, createBackup, exportTo, restoreFile, stamp };
