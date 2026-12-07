'use strict';
/**
 * SQLite verilənlər bazası qatı (sql.js – WebAssembly SQLite).
 * Native modul tələb etmir, ona görə Windows 7/8/10/11-də (x86 və x64) eyni işləyir.
 * Hər yazma əməliyyatından sonra baza diskə atomik şəkildə yazılır
 * (əvvəl müvəqqəti fayla, sonra rename) – elektrik kəsilsə də fayl korlanmır.
 */
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

let SQL = null;

async function loadSqlJs() {
  if (SQL) return SQL;
  const dir = path.dirname(require.resolve('sql.js'));
  const wasmBinary = fs.readFileSync(path.join(dir, 'sql-wasm.wasm'));
  SQL = await initSqlJs({ wasmBinary });
  return SQL;
}

class Database {
  constructor(sqlDb, file) {
    this.db = sqlDb;
    this.file = file;
    this.depth = 0;
    this.dirty = false;
    this.db.run('PRAGMA foreign_keys = ON');
  }

  static async open(file) {
    const S = await loadSqlJs();
    let sqlDb;
    if (file && fs.existsSync(file) && fs.statSync(file).size > 0) {
      sqlDb = new S.Database(fs.readFileSync(file));
    } else if (file && fs.existsSync(file + '.prev')) {
      // Əsas fayl itibsə, əvvəlki versiyadan bərpa et
      sqlDb = new S.Database(fs.readFileSync(file + '.prev'));
    } else {
      sqlDb = new S.Database();
    }
    return new Database(sqlDb, file);
  }

  /** Verilmiş baytların etibarlı SQLite bazası olduğunu yoxlayır */
  static async validate(bytes, requiredTables = []) {
    const S = await loadSqlJs();
    const header = Buffer.from(bytes.slice(0, 16)).toString('latin1');
    if (!header.startsWith('SQLite format 3')) throw new Error('Fayl SQLite bazası deyil');
    const d = new S.Database(bytes);
    try {
      const ok = d.exec('PRAGMA integrity_check')[0].values[0][0];
      if (ok !== 'ok') throw new Error('Baza zədələnib: ' + ok);
      const names = (d.exec("SELECT name FROM sqlite_master WHERE type='table'")[0] || { values: [] }).values.map(r => r[0]);
      for (const t of requiredTables) {
        if (!names.includes(t)) throw new Error('Bu fayl İşPOS bazası deyil (cədvəl yoxdur: ' + t + ')');
      }
    } finally {
      d.close();
    }
    return true;
  }

  _bind(params) {
    if (params === undefined || params === null) return undefined;
    if (Array.isArray(params)) return params.map(v => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
    const o = {};
    for (const k of Object.keys(params)) {
      const v = params[k];
      o[k.startsWith('@') || k.startsWith(':') || k.startsWith('$') ? k : '@' + k] = v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v;
    }
    return o;
  }

  all(sql, params) {
    const st = this.db.prepare(sql);
    try {
      const b = this._bind(params);
      if (b) st.bind(b);
      const rows = [];
      while (st.step()) rows.push(st.getAsObject());
      return rows;
    } finally {
      st.free();
    }
  }

  get(sql, params) {
    return this.all(sql, params)[0] || null;
  }

  value(sql, params) {
    const r = this.get(sql, params);
    if (!r) return null;
    return r[Object.keys(r)[0]];
  }

  run(sql, params) {
    const st = this.db.prepare(sql);
    try {
      const b = this._bind(params);
      if (b) st.bind(b);
      st.step();
    } finally {
      st.free();
    }
    const changes = this.db.getRowsModified();
    const lastId = this.db.exec('SELECT last_insert_rowid()')[0].values[0][0];
    this.dirty = true;
    if (this.depth === 0) this.persist();
    return { changes, lastId };
  }

  exec(sql) {
    this.db.exec(sql);
    this.dirty = true;
    if (this.depth === 0) this.persist();
  }

  /** Bir neçə əməliyyatı tək tranzaksiyada icra edir. Xəta olsa hamısı geri qaytarılır. */
  tx(fn) {
    if (this.depth > 0) {
      this.depth++;
      try {
        return fn();
      } finally {
        this.depth--;
      }
    }
    this.db.exec('BEGIN');
    this.depth = 1;
    let result;
    try {
      result = fn();
      this.db.exec('COMMIT');
    } catch (e) {
      try { this.db.exec('ROLLBACK'); } catch (_) { /* ignore */ }
      this.depth = 0;
      throw e;
    }
    this.depth = 0;
    this.persist();
    return result;
  }

  export() {
    const data = this.db.export();
    // export() bəzi PRAGMA-ları sıfırlayır
    this.db.run('PRAGMA foreign_keys = ON');
    return data;
  }

  persist() {
    if (!this.file) { this.dirty = false; return; }
    const data = this.export();
    const tmp = this.file + '.tmp';
    const fd = fs.openSync(tmp, 'w');
    try {
      fs.writeSync(fd, data, 0, data.length, 0);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    try {
      if (fs.existsSync(this.file)) {
        try { fs.copyFileSync(this.file, this.file + '.prev'); } catch (_) { /* ignore */ }
      }
      fs.renameSync(tmp, this.file);
    } catch (e) {
      // Windows-da antivirus faylı kilidləyə bilər – birbaşa yazmağa çalış
      fs.writeFileSync(this.file, data);
      try { fs.unlinkSync(tmp); } catch (_) { /* ignore */ }
    }
    this.dirty = false;
  }

  close() {
    if (this.dirty) this.persist();
    this.db.close();
  }
}

module.exports = { Database, loadSqlJs };
