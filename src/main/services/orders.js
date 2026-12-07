'use strict';
/**
 * Menyu/aksesuar sifarişləri. Sifarişə məhsul əlavə edildikdə anbardan dərhal çıxılır,
 * sifariş ləğv edildikdə və ya məhsul silindikdə anbara geri qaytarılır.
 */
const { fail, now, int, num, str, audit, dayKey } = require('./core');
const products = require('./products');
const tables = require('./tables');
const { hasPerm } = require('../../shared/permissions');

const STATUS = { open: 'Açıq', held: 'Gözləmədə', paid: 'Ödənilib', cancelled: 'Ləğv edilib' };

function nextOrderNo(ctx) {
  const prefix = 'S' + dayKey(now(ctx)).replace(/-/g, '').slice(2) + '-';
  const last = ctx.db.value('SELECT order_no FROM orders WHERE order_no LIKE ? ORDER BY id DESC LIMIT 1', [prefix + '%']);
  const n = last ? parseInt(last.slice(prefix.length), 10) + 1 : 1;
  return prefix + String(n).padStart(3, '0');
}

function getOrder(ctx, id) {
  const { db } = ctx;
  const o = db.get(`SELECT o.*, t.name AS table_name, u.full_name AS user_name FROM orders o
    LEFT JOIN console_tables t ON t.id = o.table_id LEFT JOIN users u ON u.id = o.user_id WHERE o.id = ?`, [id]);
  if (!o) fail('Sifariş tapılmadı');
  o.items = db.all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [id]);
  o.total = o.items.reduce((a, i) => a + Math.round(i.qty * i.unit_price), 0);
  o.unsent = o.items.reduce((a, i) => a + Math.max(0, i.qty - i.sent_qty), 0);
  return o;
}

function requireEditable(ctx, id) {
  const o = getOrder(ctx, id);
  if (o.status !== 'open' && o.status !== 'held') fail('Bu sifariş artıq bağlanıb (' + STATUS[o.status] + ')');
  return o;
}

function list(ctx, { status, from, to, session_id, limit } = {}) {
  let sql = `SELECT o.*, t.name AS table_name, u.full_name AS user_name,
      (SELECT COALESCE(SUM(ROUND(qty*unit_price)),0) FROM order_items WHERE order_id=o.id) AS total,
      (SELECT COALESCE(SUM(qty),0) FROM order_items WHERE order_id=o.id) AS item_count
    FROM orders o LEFT JOIN console_tables t ON t.id=o.table_id LEFT JOIN users u ON u.id=o.user_id WHERE 1=1`;
  const p = [];
  if (status) {
    const st = Array.isArray(status) ? status : [status];
    sql += ` AND o.status IN (${st.map(() => '?').join(',')})`; p.push(...st);
  }
  if (session_id) { sql += ' AND o.session_id = ?'; p.push(session_id); }
  if (from) { sql += ' AND o.created_at >= ?'; p.push(from); }
  if (to) { sql += ' AND o.created_at < ?'; p.push(to); }
  return ctx.db.all(sql + ' ORDER BY o.id DESC LIMIT ' + Math.min(2000, Number(limit) || 300), p);
}

/** Yeni sifariş. table_id verilərsə masanın aktiv sessiyasına bağlanır (bir sessiya – bir açıq sifariş). */
function create(ctx, { table_id, customer, note } = {}) {
  const { db } = ctx;
  return db.tx(() => {
    let session = null;
    if (table_id) {
      session = tables.openSessionFor(db, table_id);
      if (!session) fail('Masa aktiv deyil. Əvvəlcə masanı başladın');
      const existing = db.get("SELECT id FROM orders WHERE session_id = ? AND status IN ('open','held') ORDER BY id LIMIT 1", [session.id]);
      if (existing) return getOrder(ctx, existing.id);
    }
    const ts = now(ctx);
    const r = db.run(`INSERT INTO orders (order_no, session_id, table_id, status, customer, note, user_id, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?)`, [nextOrderNo(ctx), session ? session.id : null, table_id || null, 'open',
      str(customer, 'Müştəri', { max: 100 }), str(note, 'Qeyd', { max: 300 }), ctx.user && ctx.user.id, ts, ts]);
    audit(ctx, 'Yeni sifariş', (table_id ? 'Masa: ' + tables.getTable(db, table_id).name : 'Ayrı sifariş') + ` (#${r.lastId})`);
    return getOrder(ctx, r.lastId);
  });
}

function touch(ctx, id) { ctx.db.run('UPDATE orders SET updated_at = ? WHERE id = ?', [now(ctx), id]); }

function addItem(ctx, { order_id, product_id, qty }) {
  const { db } = ctx;
  qty = num(qty || 1, 'Say', { min: 0.001 });
  return db.tx(() => {
    const o = requireEditable(ctx, order_id);
    const p = products.getProduct(ctx, product_id);
    if (!p.active) fail('Məhsul aktiv deyil');
    products.moveStock(ctx, p.id, -qty, 'sale', { ref_type: 'order', ref_id: o.id, note: 'Sifariş ' + o.order_no });
    const ex = db.get('SELECT * FROM order_items WHERE order_id = ? AND product_id = ? AND unit_price = ?', [o.id, p.id, p.sale_price]);
    if (ex) db.run('UPDATE order_items SET qty = qty + ? WHERE id = ?', [qty, ex.id]);
    else {
      db.run(`INSERT INTO order_items (order_id, product_id, name, kind, qty, unit_price, unit_cost, sent_qty, created_at)
        VALUES (?,?,?,?,?,?,?,0,?)`, [o.id, p.id, p.name, p.kind, qty, p.sale_price, p.cost_price, now(ctx)]);
    }
    touch(ctx, o.id);
    return getOrder(ctx, o.id);
  });
}

function setItemQty(ctx, { item_id, qty }) {
  const { db } = ctx;
  qty = num(qty, 'Say', { min: 0 });
  return db.tx(() => {
    const it = db.get('SELECT * FROM order_items WHERE id = ?', [item_id]);
    if (!it) fail('Sifariş məhsulu tapılmadı');
    const o = requireEditable(ctx, it.order_id);
    const delta = Math.round((qty - it.qty) * 1000) / 1000;
    if (delta === 0) return o;
    if (delta < 0 && qty < it.sent_qty && !hasPerm(ctx.user, 'orders.cancel')) {
      fail('Mətbəxə göndərilmiş məhsulu azaltmaq üçün "Sifarişi ləğv etmək" səlahiyyəti lazımdır', 'FORBIDDEN');
    }
    if (it.product_id) {
      products.moveStock(ctx, it.product_id, -delta, delta > 0 ? 'sale' : 'return', { ref_type: 'order', ref_id: o.id, note: 'Sifariş ' + o.order_no });
    }
    if (qty === 0) db.run('DELETE FROM order_items WHERE id = ?', [it.id]);
    else db.run('UPDATE order_items SET qty = ?, sent_qty = MIN(sent_qty, ?) WHERE id = ?', [qty, qty, it.id]);
    if (delta < 0 && it.sent_qty > 0) audit(ctx, 'Sifarişdən məhsul çıxarıldı', `${o.order_no}: ${it.name} ${it.qty} → ${qty}`);
    touch(ctx, o.id);
    return getOrder(ctx, o.id);
  });
}

function removeItem(ctx, { item_id }) { return setItemQty(ctx, { item_id, qty: 0 }); }

function setStatus(ctx, { order_id, status, customer, note }) {
  if (!['open', 'held'].includes(status)) fail('Yanlış status');
  return ctx.db.tx(() => {
    const o = requireEditable(ctx, order_id);
    ctx.db.run('UPDATE orders SET status = ?, customer = COALESCE(?, customer), note = COALESCE(?, note), updated_at = ? WHERE id = ?',
      [status, customer === undefined ? null : str(customer, 'Müştəri', { max: 100 }), note === undefined ? null : str(note, 'Qeyd', { max: 300 }), now(ctx), o.id]);
    if (status === 'held') audit(ctx, 'Sifariş gözləməyə alındı', o.order_no);
    return getOrder(ctx, o.id);
  });
}

/** Sifarişi ləğv edir və bütün məhsulları anbara qaytarır */
function cancel(ctx, { order_id, reason }) {
  const { db } = ctx;
  return db.tx(() => {
    const o = requireEditable(ctx, order_id);
    if (o.items.length && !hasPerm(ctx.user, 'orders.cancel')) fail('Sifarişi ləğv etmək üçün səlahiyyətiniz yoxdur', 'FORBIDDEN');
    for (const it of o.items) {
      if (it.product_id) products.moveStock(ctx, it.product_id, it.qty, 'return', { ref_type: 'order', ref_id: o.id, note: 'Ləğv: ' + o.order_no });
    }
    db.run("UPDATE orders SET status = 'cancelled', note = TRIM(COALESCE(note,'') || ' Ləğv səbəbi: ' || ?), updated_at = ? WHERE id = ?",
      [str(reason, 'Səbəb', { max: 200 }) || '-', now(ctx), o.id]);
    audit(ctx, 'Sifariş ləğv edildi', `${o.order_no}, ${(o.total / 100).toFixed(2)} AZN. Səbəb: ${reason || '-'}`);
    return getOrder(ctx, o.id);
  });
}

/** Mətbəxə göndərilməmiş məhsulları qaytarır və onları göndərilmiş kimi qeyd edir */
function markSentToKitchen(ctx, { order_id, all }) {
  const { db } = ctx;
  return db.tx(() => {
    const o = requireEditable(ctx, order_id);
    const lines = o.items
      .map(i => ({ name: i.name, qty: all ? i.qty : Math.round((i.qty - i.sent_qty) * 1000) / 1000, kind: i.kind }))
      .filter(l => l.qty > 0);
    if (!lines.length) fail('Mətbəxə göndəriləcək yeni məhsul yoxdur');
    db.run('UPDATE order_items SET sent_qty = qty WHERE order_id = ?', [o.id]);
    db.run('UPDATE orders SET kitchen_sent_at = ?, updated_at = ? WHERE id = ?', [now(ctx), now(ctx), o.id]);
    audit(ctx, 'Mətbəxə göndərildi', `${o.order_no}: ${lines.map(l => l.name + ' × ' + l.qty).join(', ')}`);
    return { order: getOrder(ctx, o.id), lines };
  });
}

/** POS səbətindən birbaşa sifariş yaradır (gözləməyə almaq və ya masaya əlavə etmək üçün) */
function createFromCart(ctx, { items, table_id, customer, note, status }) {
  if (!Array.isArray(items) || !items.length) fail('Səbət boşdur');
  return ctx.db.tx(() => {
    const o = create(ctx, { table_id, customer, note });
    for (const it of items) addItem(ctx, { order_id: o.id, product_id: int(it.product_id, 'Məhsul'), qty: it.qty });
    if (status === 'held') setStatus(ctx, { order_id: o.id, status: 'held' });
    return getOrder(ctx, o.id);
  });
}

module.exports = {
  STATUS, getOrder, list, create, addItem, setItemQty, removeItem, setStatus, cancel, markSentToKitchen, createFromCart
};
