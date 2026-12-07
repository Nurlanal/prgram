'use strict';

class AppError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'AppError';
    this.code = code || 'APP_ERROR';
    this.userMessage = true;
  }
}

function fail(msg, code) { throw new AppError(msg, code); }

function now(ctx) { return ctx && ctx.clock ? ctx.clock() : Date.now(); }

function int(v, name, { min = null, max = null, allowNull = false } = {}) {
  if ((v === null || v === undefined || v === '') && allowNull) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || Math.round(n) !== n) fail(`${name}: düzgün tam ədəd daxil edin`);
  if (min !== null && n < min) fail(`${name}: minimum ${min} olmalıdır`);
  if (max !== null && n > max) fail(`${name}: maksimum ${max} olmalıdır`);
  return n;
}

function num(v, name, { min = null, allowNull = false } = {}) {
  if ((v === null || v === undefined || v === '') && allowNull) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) fail(`${name}: düzgün rəqəm daxil edin`);
  if (min !== null && n < min) fail(`${name}: minimum ${min} olmalıdır`);
  return Math.round(n * 1000) / 1000;
}

function str(v, name, { required = false, max = 500 } = {}) {
  const s = v === null || v === undefined ? '' : String(v).trim();
  if (required && !s) fail(`${name} boş ola bilməz`);
  if (s.length > max) fail(`${name} çox uzundur`);
  return s;
}

/** Qəpiki AZN mətninə çevirir: 1250 -> "12.50" */
function azn(q) {
  const n = Math.round(Number(q) || 0);
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  return sign + Math.floor(a / 100) + '.' + String(a % 100).padStart(2, '0');
}

function audit(ctx, action, details) {
  const u = ctx.user || {};
  ctx.db.run(
    'INSERT INTO audit_log (user_id, username, action, details, created_at) VALUES (?,?,?,?,?)',
    [u.id || null, u.username || 'sistem', action, typeof details === 'string' ? details : JSON.stringify(details || ''), now(ctx)]
  );
}

function getSetting(db, key, def = null) {
  const r = db.get('SELECT value FROM settings WHERE key = ?', [key]);
  if (!r) return def;
  try { return JSON.parse(r.value); } catch (_) { return r.value; }
}

function setSetting(db, key, value) {
  db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, JSON.stringify(value)]);
}

function pad(n, w = 2) { return String(n).padStart(w, '0'); }

function dayKey(ts) {
  const d = new Date(ts);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function startOfDay(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }

module.exports = { AppError, fail, now, int, num, str, azn, audit, getSetting, setSetting, pad, dayKey, startOfDay };
