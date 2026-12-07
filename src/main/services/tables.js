'use strict';
/**
 * PlayStation masaları və oyun sessiyaları.
 * Vaxt "seqmentlərlə" hesablanır: masa dəyişdikdə köhnə masanın qiyməti ilə hesablanmış
 * məbləğ accrued_amount-a (milliqəpik) toplanır və yeni seqment başlayır.
 */
const { fail, now, int, str, audit, getSetting } = require('./core');

const CONSOLE_TYPES = ['PS3', 'PS4', 'PS5', 'Digər'];
const OPEN_SESSION = "status IN ('running','paused','stopped')";

function segmentMs(s, t) {
  if (s.status === 'stopped' || s.status === 'closed' || s.status === 'cancelled') {
    return Math.max(0, (s.total_ms || 0) - s.accrued_ms);
  }
  let ms = t - s.segment_start - s.paused_ms;
  if (s.pause_started) ms -= (t - s.pause_started);
  return Math.max(0, ms);
}

function roundingMinutes(db) {
  const r = Number(getSetting(db, 'billing_round_minutes', 1));
  return r > 0 ? r : 1;
}

/** Sessiyanın cari vəziyyətinə görə vaxt və məbləği hesablayır */
function computeCharge(s, t, roundMin = 1) {
  const segMs = segmentMs(s, t);
  const totalMs = s.accrued_ms + segMs;
  let billedMin = totalMs > 0 ? Math.ceil(totalMs / 60000 / roundMin - 1e-9) * roundMin : 0;
  if (totalMs > 0 && s.min_minutes > 0 && billedMin < s.min_minutes) billedMin = s.min_minutes;
  const extraMs = Math.max(0, billedMin * 60000 - totalMs);
  const milli = s.accrued_amount + (segMs * s.rate) / 3600 + (extraMs * s.rate) / 3600;
  return { elapsed_ms: totalMs, billed_minutes: billedMin, amount: Math.round(milli / 1000) };
}

function pushHistory(s, ev) {
  let h = [];
  try { h = JSON.parse(s.history || '[]'); } catch (_) { h = []; }
  h.push(ev);
  return JSON.stringify(h);
}

function getTable(db, id) {
  const t = db.get('SELECT * FROM console_tables WHERE id = ? AND active = 1', [id]);
  if (!t) fail('Masa tapılmadı');
  return t;
}

function openSessionFor(db, tableId) {
  return db.get(`SELECT * FROM table_sessions WHERE table_id = ? AND ${OPEN_SESSION} ORDER BY id DESC LIMIT 1`, [tableId]);
}

function sessionOrdersTotal(db, sessionId) {
  return db.value(`SELECT COALESCE(SUM(ROUND(oi.qty * oi.unit_price)),0) FROM order_items oi
    JOIN orders o ON o.id = oi.order_id WHERE o.session_id = ? AND o.status IN ('open','held')`, [sessionId]) || 0;
}

function decorate(db, t, ts, roundMin) {
  const s = openSessionFor(db, t.id);
  const out = { ...t, session: null };
  if (s) {
    const c = computeCharge(s, ts, roundMin);
    const orders = sessionOrdersTotal(db, s.id);
    out.session = {
      id: s.id, status: s.status, started_at: s.started_at, segment_start: s.segment_start,
      paused_ms: s.paused_ms, pause_started: s.pause_started, accrued_ms: s.accrued_ms,
      accrued_amount: s.accrued_amount, rate: s.rate, min_minutes: s.min_minutes,
      ended_at: s.ended_at, total_ms: s.total_ms,
      elapsed_ms: c.elapsed_ms, billed_minutes: c.billed_minutes, time_amount: c.amount,
      orders_total: orders, total: c.amount + orders
    };
  }
  return out;
}

function list(ctx) {
  const { db } = ctx;
  const t = now(ctx);
  const rm = roundingMinutes(db);
  return {
    server_time: t,
    round_minutes: rm,
    tables: db.all('SELECT * FROM console_tables WHERE active = 1 ORDER BY sort, console_type, name').map(x => decorate(db, x, t, rm))
  };
}

function get(ctx, id) {
  const t = now(ctx);
  return decorate(ctx.db, getTable(ctx.db, id), t, roundingMinutes(ctx.db));
}

function save(ctx, data) {
  const { db } = ctx;
  const name = str(data.name, 'Masa adı', { required: true, max: 40 });
  const console_type = CONSOLE_TYPES.includes(data.console_type) ? data.console_type : fail('Konsol növünü seçin');
  const hourly_rate = int(data.hourly_rate, 'Saatlıq qiymət', { min: 0, max: 100000000 });
  const min_minutes = int(data.min_minutes || 0, 'Minimum müddət', { min: 0, max: 1440 });
  const sort = int(data.sort || 0, 'Sıra', { min: 0 });
  const note = str(data.note, 'Qeyd', { max: 200 });
  return db.tx(() => {
    const dup = db.get('SELECT id FROM console_tables WHERE name = ? AND active = 1 AND id != ?', [name, data.id || 0]);
    if (dup) fail('Bu adda masa artıq mövcuddur');
    if (data.id) {
      const old = getTable(db, data.id);
      db.run('UPDATE console_tables SET name=?, console_type=?, hourly_rate=?, min_minutes=?, sort=?, note=? WHERE id=?',
        [name, console_type, hourly_rate, min_minutes, sort, note, data.id]);
      audit(ctx, 'Masa redaktəsi', `${old.name} → ${name}, ${console_type}, ${(hourly_rate / 100).toFixed(2)} AZN/saat, min ${min_minutes} dəq`);
      return get(ctx, data.id);
    }
    // eyni adlı silinmiş masa varsa adını dəyiş ki, UNIQUE pozulmasın
    db.run("UPDATE console_tables SET name = name || ' (silinib #' || id || ')' WHERE name = ? AND active = 0", [name]);
    const r = db.run('INSERT INTO console_tables (name, console_type, hourly_rate, min_minutes, sort, note, status, active, created_at) VALUES (?,?,?,?,?,?,?,1,?)',
      [name, console_type, hourly_rate, min_minutes, sort, note, 'free', now(ctx)]);
    audit(ctx, 'Yeni masa', `${name}, ${console_type}, ${(hourly_rate / 100).toFixed(2)} AZN/saat`);
    return get(ctx, r.lastId);
  });
}

function remove(ctx, id) {
  const { db } = ctx;
  return db.tx(() => {
    const t = getTable(db, id);
    if (openSessionFor(db, id)) fail('Aktiv sessiyası olan masanı silmək olmaz');
    db.run('UPDATE console_tables SET active = 0 WHERE id = ?', [id]);
    audit(ctx, 'Masa silindi', t.name);
    return true;
  });
}

function start(ctx, tableId) {
  const { db } = ctx;
  return db.tx(() => {
    const t = getTable(db, tableId);
    if (openSessionFor(db, tableId)) fail('Masa artıq aktivdir');
    const ts = now(ctx);
    const history = JSON.stringify([{ t: ts, e: 'start', table: t.name, user: ctx.user && ctx.user.username }]);
    db.run(`INSERT INTO table_sessions (table_id, status, started_at, segment_start, rate, min_minutes, user_id, history)
      VALUES (?, 'running', ?, ?, ?, ?, ?, ?)`, [t.id, ts, ts, t.hourly_rate, t.min_minutes, ctx.user && ctx.user.id, history]);
    db.run("UPDATE console_tables SET status = 'active' WHERE id = ?", [t.id]);
    audit(ctx, 'Masa başladı', t.name);
    return get(ctx, tableId);
  });
}

function requireSession(db, tableId) {
  const s = openSessionFor(db, tableId);
  if (!s) fail('Masada aktiv sessiya yoxdur');
  return s;
}

function pause(ctx, tableId) {
  const { db } = ctx;
  return db.tx(() => {
    const t = getTable(db, tableId);
    const s = requireSession(db, tableId);
    if (s.status !== 'running') fail('Yalnız işləyən masanı fasiləyə almaq olar');
    const ts = now(ctx);
    db.run("UPDATE table_sessions SET status='paused', pause_started=?, history=? WHERE id=?",
      [ts, pushHistory(s, { t: ts, e: 'pause', user: ctx.user && ctx.user.username }), s.id]);
    db.run("UPDATE console_tables SET status='paused' WHERE id=?", [t.id]);
    audit(ctx, 'Masa fasilədə', t.name);
    return get(ctx, tableId);
  });
}

function resume(ctx, tableId) {
  const { db } = ctx;
  return db.tx(() => {
    const t = getTable(db, tableId);
    const s = requireSession(db, tableId);
    const ts = now(ctx);
    if (s.status === 'paused') {
      const add = ts - s.pause_started;
      db.run("UPDATE table_sessions SET status='running', paused_ms = paused_ms + ?, pause_started = NULL, history=? WHERE id=?",
        [add, pushHistory(s, { t: ts, e: 'resume', user: ctx.user && ctx.user.username }), s.id]);
    } else if (s.status === 'stopped') {
      // Dayandırılmış masanı davam etdir: dayanma müddəti fasilə kimi sayılır
      const add = ts - s.ended_at;
      db.run(`UPDATE table_sessions SET status='running', paused_ms = paused_ms + ?, ended_at = NULL, total_ms = NULL,
        amount = NULL, history=? WHERE id=?`, [add, pushHistory(s, { t: ts, e: 'continue', user: ctx.user && ctx.user.username }), s.id]);
    } else fail('Masa artıq işləyir');
    db.run("UPDATE console_tables SET status='active' WHERE id=?", [t.id]);
    audit(ctx, 'Masa davam etdi', t.name);
    return get(ctx, tableId);
  });
}

function stop(ctx, tableId) {
  const { db } = ctx;
  return db.tx(() => {
    const t = getTable(db, tableId);
    let s = requireSession(db, tableId);
    if (s.status === 'stopped') return get(ctx, tableId);
    const ts = now(ctx);
    let pausedMs = s.paused_ms;
    if (s.status === 'paused') pausedMs += ts - s.pause_started;
    const segMs = Math.max(0, ts - s.segment_start - pausedMs);
    const total = s.accrued_ms + segMs;
    s = { ...s, status: 'stopped', paused_ms: pausedMs, pause_started: null, total_ms: total, ended_at: ts };
    const c = computeCharge(s, ts, roundingMinutes(db));
    db.run(`UPDATE table_sessions SET status='stopped', paused_ms=?, pause_started=NULL, ended_at=?, total_ms=?, amount=?, history=? WHERE id=?`,
      [pausedMs, ts, total, c.amount, pushHistory(s, { t: ts, e: 'stop', user: ctx.user && ctx.user.username }), s.id]);
    db.run("UPDATE console_tables SET status='awaiting' WHERE id=?", [t.id]);
    audit(ctx, 'Masa dayandırıldı', `${t.name}: ${Math.round(total / 60000)} dəq, ${(c.amount / 100).toFixed(2)} AZN`);
    return get(ctx, tableId);
  });
}

/** Aktiv sessiyanı başqa boş masaya köçürür */
function move(ctx, { from_id, to_id }) {
  const { db } = ctx;
  return db.tx(() => {
    const from = getTable(db, from_id);
    const to = getTable(db, to_id);
    if (from.id === to.id) fail('Eyni masanı seçmisiniz');
    if (openSessionFor(db, to.id)) fail(to.name + ' masası boş deyil');
    const s = requireSession(db, from.id);
    const ts = now(ctx);
    let pausedMs = s.paused_ms;
    if (s.status === 'paused') pausedMs += ts - s.pause_started;
    let segMs;
    if (s.status === 'stopped') segMs = Math.max(0, s.total_ms - s.accrued_ms);
    else segMs = Math.max(0, ts - s.segment_start - pausedMs);
    const accruedMs = s.accrued_ms + segMs;
    const accruedAmount = s.accrued_amount + Math.round((segMs * s.rate) / 3600);
    const hist = pushHistory(s, { t: ts, e: 'move', from: from.name, to: to.name, user: ctx.user && ctx.user.username });
    const newStatus = s.status === 'stopped' ? 'running' : s.status;
    db.run(`UPDATE table_sessions SET table_id=?, rate=?, accrued_ms=?, accrued_amount=?, segment_start=?, paused_ms=0,
      pause_started=?, status=?, ended_at=NULL, total_ms=NULL, amount=NULL, history=? WHERE id=?`,
      [to.id, to.hourly_rate, accruedMs, accruedAmount, ts, newStatus === 'paused' ? ts : null, newStatus, hist, s.id]);
    db.run("UPDATE orders SET table_id=? WHERE session_id=?", [to.id, s.id]);
    db.run("UPDATE console_tables SET status='free' WHERE id=?", [from.id]);
    db.run('UPDATE console_tables SET status=? WHERE id=?', [newStatus === 'paused' ? 'paused' : 'active', to.id]);
    audit(ctx, 'Masa dəyişdirildi', `${from.name} → ${to.name}`);
    return get(ctx, to.id);
  });
}

/** Səhvən açılmış sessiyanı ləğv edir (sifariş yoxdursa) */
function cancelSession(ctx, { table_id, reason }) {
  const { db } = ctx;
  return db.tx(() => {
    const t = getTable(db, table_id);
    const s = requireSession(db, table_id);
    const cnt = db.value("SELECT COUNT(*) FROM orders o JOIN order_items oi ON oi.order_id=o.id WHERE o.session_id=? AND o.status IN ('open','held')", [s.id]);
    if (cnt > 0) fail('Masada sifariş var. Əvvəlcə sifarişləri ləğv edin və ya hesabı bağlayın');
    const ts = now(ctx);
    db.run("UPDATE table_sessions SET status='cancelled', ended_at=?, note=?, history=? WHERE id=?",
      [ts, str(reason, 'Səbəb', { max: 200 }), pushHistory(s, { t: ts, e: 'cancel', user: ctx.user && ctx.user.username }), s.id]);
    db.run("UPDATE orders SET status='cancelled' WHERE session_id=? AND status IN ('open','held')", [s.id]);
    db.run("UPDATE console_tables SET status='free' WHERE id=?", [t.id]);
    audit(ctx, 'Masa sessiyası ləğv edildi', `${t.name}. Səbəb: ${reason || '-'}`);
    return get(ctx, table_id);
  });
}

/** Hesab bağlanarkən istifadə olunur: sessiyanı dayandırır və hesabı qaytarır */
function billForTable(ctx, tableId) {
  const { db } = ctx;
  let s = openSessionFor(db, tableId);
  if (!s) fail('Masada aktiv sessiya yoxdur');
  if (s.status !== 'stopped') { stop(ctx, tableId); s = openSessionFor(db, tableId); }
  const t = getTable(db, tableId);
  return { table: t, session: s };
}

module.exports = {
  CONSOLE_TYPES, computeCharge, roundingMinutes, list, get, save, remove, start, pause, resume, stop, move,
  cancelSession, billForTable, openSessionFor, getTable
};
