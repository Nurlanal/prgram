'use strict';
/**
 * Satış və ödəniş. Bütün mənbələr (masa hesabı, sifariş, sürətli satış, çap xidməti)
 * eyni checkout funksiyasından keçir: unikal qəbz nömrəsi, kassa hərəkəti, anbar.
 */
const { fail, now, int, num, str, audit, dayKey } = require('./core');
const products = require('./products');
const tables = require('./tables');
const orders = require('./orders');
const cash = require('./cash');
const { hasPerm } = require('../../shared/permissions');

const KIND_NAMES = { ps: 'PlayStation', menu: 'Menyu', accessory: 'Aksesuar', print: 'Çap xidməti', other: 'Digər' };
const METHOD_NAMES = { cash: 'Nağd', card: 'Kart', mixed: 'Qarışıq (nağd + kart)' };

function nextReceiptNo(ctx) {
  const prefix = dayKey(now(ctx)).replace(/-/g, '').slice(2) + '-';
  const last = ctx.db.value('SELECT receipt_no FROM sales WHERE receipt_no LIKE ? ORDER BY id DESC LIMIT 1', [prefix + '%']);
  const n = last ? parseInt(last.slice(prefix.length), 10) + 1 : 1;
  return prefix + String(n).padStart(4, '0');
}

function fmtMinutes(m) {
  const h = Math.floor(m / 60);
  return (h ? h + ' saat ' : '') + (m % 60 || !h ? (m % 60) + ' dəq' : '').trim();
}
function fmtDuration(ms) {
  const s = Math.floor(ms / 1000);
  const p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

function orderLines(order) {
  return order.items.map(i => ({
    kind: i.kind === 'accessory' ? 'accessory' : i.kind === 'other' ? 'other' : 'menu',
    product_id: i.product_id, ref_id: order.id, name: i.name, qty: i.qty, unit_price: i.unit_price,
    unit_cost: i.unit_cost, total: Math.round(i.qty * i.unit_price), stock_deducted: 1
  }));
}

/** Ödəniş üçün sətirləri (və sonradan bağlanacaq obyektləri) hazırlayır. Heç nə dəyişmir (masa istisna – dayandırılır). */
function buildLines(ctx, args) {
  const { db } = ctx;
  const out = { lines: [], source: args.source, close: [] };
  if (args.source === 'table') {
    const { table, session } = tables.billForTable(ctx, int(args.table_id, 'Masa'));
    out.table_name = table.name;
    out.session_id = session.id;
    const charge = tables.computeCharge(session, session.ended_at, tables.roundingMinutes(db));
    out.lines.push({
      kind: 'ps', product_id: null, ref_id: session.id,
      name: `${table.name} (${table.console_type}) – ${fmtMinutes(charge.billed_minutes)} [${fmtDuration(session.total_ms)}]`,
      qty: 1, unit_price: session.amount, unit_cost: 0, total: session.amount, stock_deducted: 0
    });
    const os = db.all("SELECT id FROM orders WHERE session_id = ? AND status IN ('open','held')", [session.id]);
    for (const o of os) {
      const full = orders.getOrder(ctx, o.id);
      out.lines.push(...orderLines(full));
      out.close.push({ type: 'order', id: o.id });
    }
    out.close.push({ type: 'session', id: session.id, table_id: table.id });
  } else if (args.source === 'order') {
    const o = orders.getOrder(ctx, int(args.order_id, 'Sifariş'));
    if (o.status !== 'open' && o.status !== 'held') fail('Bu sifariş artıq bağlanıb');
    if (o.session_id) fail('Bu sifariş masaya bağlıdır. Hesabı masadan bağlayın');
    if (!o.items.length) fail('Sifariş boşdur');
    out.customer = o.customer;
    out.lines.push(...orderLines(o));
    out.close.push({ type: 'order', id: o.id });
  } else if (args.source === 'quick') {
    if (!Array.isArray(args.items) || !args.items.length) fail('Səbət boşdur');
    for (const it of args.items) {
      const qty = num(it.qty, 'Say', { min: 0.001 });
      if (it.product_id) {
        const p = products.getProduct(ctx, int(it.product_id, 'Məhsul'));
        if (!p.active) fail(`"${p.name}" aktiv deyil`);
        out.lines.push({
          kind: p.kind === 'accessory' ? 'accessory' : p.kind === 'other' ? 'other' : 'menu', product_id: p.id, ref_id: null,
          name: p.name, qty, unit_price: p.sale_price, unit_cost: p.cost_price, total: Math.round(qty * p.sale_price), stock_deducted: 0
        });
      } else {
        const price = int(it.unit_price, 'Qiymət', { min: 0 });
        out.lines.push({
          kind: 'other', product_id: null, ref_id: null, name: str(it.name, 'Ad', { required: true, max: 120 }), qty,
          unit_price: price, unit_cost: 0, total: Math.round(qty * price), stock_deducted: 0
        });
      }
    }
  } else if (args.source === 'print') {
    const ids = (args.print_job_ids || []).map(x => int(x, 'Çap sifarişi'));
    if (!ids.length) fail('Çap sifarişi seçilməyib');
    for (const id of ids) {
      const j = db.get('SELECT * FROM print_jobs WHERE id = ?', [id]);
      if (!j) fail('Çap sifarişi tapılmadı');
      if (j.payment_status !== 'unpaid') fail('Çap sifarişi artıq ödənilib');
      out.customer = out.customer || j.customer;
      const qty = j.pages * j.copies;
      out.lines.push({
        kind: 'print', product_id: null, ref_id: j.id,
        name: `${j.service_name}${j.file_name ? ' – ' + j.file_name : ''} (${j.pages} × ${j.copies})`,
        qty, unit_price: j.unit_price, unit_cost: 0, total: j.total, stock_deducted: 0
      });
      out.close.push({ type: 'print', id: j.id });
    }
  } else fail('Naməlum satış növü');
  return out;
}

/** Masa hesabını önizləmə (ödənişsiz) */
function previewTableBill(ctx, table_id) {
  return ctx.db.tx(() => {
    const b = buildLines(ctx, { source: 'table', table_id });
    return { table_name: b.table_name, session_id: b.session_id, lines: b.lines, subtotal: b.lines.reduce((a, l) => a + l.total, 0) };
  });
}

function checkout(ctx, args) {
  const { db } = ctx;
  return db.tx(() => {
    const shift = cash.requireOpenShift(ctx);
    const b = buildLines(ctx, args);
    const subtotal = b.lines.reduce((a, l) => a + l.total, 0);
    const discount = int(args.discount || 0, 'Endirim', { min: 0 });
    if (discount > 0 && !hasPerm(ctx.user, 'sales.discount')) fail('Endirim etmək üçün səlahiyyətiniz yoxdur', 'FORBIDDEN');
    if (discount > subtotal) fail('Endirim ümumi məbləğdən çox ola bilməz');
    const total = subtotal - discount;
    const pay = args.payment || {};
    const method = ['cash', 'card', 'mixed'].includes(pay.method) ? pay.method : 'cash';
    let cashAmount = 0; let cardAmount = 0; let received = 0; let change = 0;
    if (method === 'cash') {
      cashAmount = total;
      received = pay.received === undefined || pay.received === null || pay.received === '' ? total : int(pay.received, 'Alınan məbləğ', { min: 0 });
      if (received < total) fail('Alınan məbləğ kifayət deyil');
      change = received - total;
    } else if (method === 'card') {
      cardAmount = total;
      received = total;
    } else {
      cardAmount = int(pay.card, 'Kartla ödənilən', { min: 0 });
      if (cardAmount > total) fail('Kart məbləği ümumi məbləğdən çox ola bilməz');
      cashAmount = total - cardAmount;
      received = pay.received === undefined || pay.received === null || pay.received === '' ? cashAmount : int(pay.received, 'Alınan nağd', { min: 0 });
      if (received < cashAmount) fail('Alınan nağd məbləğ kifayət deyil');
      change = received - cashAmount;
      received += cardAmount;
    }
    // Sürətli satış – anbardan indi çıxılır
    const receipt_no = nextReceiptNo(ctx);
    const costTotal = b.lines.reduce((a, l) => a + Math.round(l.qty * l.unit_cost), 0);
    const ts = now(ctx);
    const u = ctx.user || {};
    const r = db.run(`INSERT INTO sales (receipt_no, source, table_name, session_id, subtotal, discount, total, cost_total, payment_method,
      cash_amount, card_amount, received, change_amount, status, shift_id, user_id, user_name, customer, note, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, 'completed', ?,?,?,?,?,?)`,
    [receipt_no, b.source, b.table_name || null, b.session_id || null, subtotal, discount, total, costTotal, method,
      cashAmount, cardAmount, received, change, shift.id, u.id || null, u.full_name || u.username || null,
      str(args.customer || b.customer, 'Müştəri', { max: 100 }) || null, str(args.note, 'Qeyd', { max: 300 }) || null, ts]);
    const saleId = r.lastId;
    for (const l of b.lines) {
      if (!l.stock_deducted && l.product_id) {
        products.moveStock(ctx, l.product_id, -l.qty, 'sale', { ref_type: 'sale', ref_id: saleId, note: 'Qəbz ' + receipt_no });
        l.stock_deducted = 1;
      }
      db.run(`INSERT INTO sale_items (sale_id, kind, product_id, ref_id, name, qty, unit_price, unit_cost, total, stock_deducted)
        VALUES (?,?,?,?,?,?,?,?,?,?)`, [saleId, l.kind, l.product_id, l.ref_id, l.name, l.qty, l.unit_price, l.unit_cost, l.total, l.stock_deducted]);
    }
    if (cashAmount > 0) cash.addMovement(ctx, { shift_id: shift.id, type: 'sale', method: 'cash', amount: cashAmount, note: 'Qəbz ' + receipt_no, ref_type: 'sale', ref_id: saleId });
    if (cardAmount > 0) cash.addMovement(ctx, { shift_id: shift.id, type: 'sale', method: 'card', amount: cardAmount, note: 'Qəbz ' + receipt_no, ref_type: 'sale', ref_id: saleId });
    for (const c of b.close) {
      if (c.type === 'order') db.run("UPDATE orders SET status='paid', sale_id=?, updated_at=? WHERE id=?", [saleId, ts, c.id]);
      if (c.type === 'session') {
        db.run("UPDATE table_sessions SET status='closed', sale_id=? WHERE id=?", [saleId, c.id]);
        db.run("UPDATE console_tables SET status='free' WHERE id=?", [c.table_id]);
      }
      if (c.type === 'print') db.run("UPDATE print_jobs SET payment_status='paid', sale_id=? WHERE id=?", [saleId, c.id]);
    }
    audit(ctx, 'Satış', `Qəbz ${receipt_no}: ${(total / 100).toFixed(2)} AZN (${METHOD_NAMES[method]})${discount ? ', endirim ' + (discount / 100).toFixed(2) : ''}${b.table_name ? ', masa ' + b.table_name : ''}`);
    return getSale(ctx, saleId);
  });
}

function getSale(ctx, id) {
  const s = ctx.db.get('SELECT * FROM sales WHERE id = ?', [id]);
  if (!s) fail('Satış tapılmadı');
  s.items = ctx.db.all('SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id', [id]);
  return s;
}

function list(ctx, { from, to, search, status, source, limit } = {}) {
  let sql = 'SELECT s.*, (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) AS item_count FROM sales s WHERE 1=1';
  const p = [];
  if (from) { sql += ' AND s.created_at >= ?'; p.push(from); }
  if (to) { sql += ' AND s.created_at < ?'; p.push(to); }
  if (status) { sql += ' AND s.status = ?'; p.push(status); }
  if (source) { sql += ' AND s.source = ?'; p.push(source); }
  if (search) {
    sql += ' AND (s.receipt_no LIKE ? OR s.customer LIKE ? OR s.table_name LIKE ? OR EXISTS (SELECT 1 FROM sale_items si WHERE si.sale_id = s.id AND si.name LIKE ?))';
    p.push('%' + search + '%', '%' + search + '%', '%' + search + '%', '%' + search + '%');
  }
  return ctx.db.all(sql + ' ORDER BY s.id DESC LIMIT ' + Math.min(5000, Number(limit) || 500), p);
}

/** Satışı ləğv edir: anbar geri qaytarılır, pul kassadan çıxılır */
function voidSale(ctx, { sale_id, reason }) {
  const { db } = ctx;
  reason = str(reason, 'Ləğv səbəbi', { required: true, max: 300 });
  return db.tx(() => {
    const s = getSale(ctx, int(sale_id, 'Satış'));
    if (s.status !== 'completed') fail('Bu satış artıq ləğv edilib');
    const shift = cash.requireOpenShift(ctx);
    for (const it of s.items) {
      if (it.product_id && it.stock_deducted) {
        products.moveStock(ctx, it.product_id, it.qty, 'return', { ref_type: 'sale', ref_id: s.id, note: 'Ləğv: qəbz ' + s.receipt_no });
      }
      if (it.kind === 'print' && it.ref_id) db.run("UPDATE print_jobs SET payment_status='refunded' WHERE id=?", [it.ref_id]);
    }
    if (s.cash_amount > 0) cash.addMovement(ctx, { shift_id: shift.id, type: 'refund', method: 'cash', amount: -s.cash_amount, note: 'Ləğv: qəbz ' + s.receipt_no, ref_type: 'sale', ref_id: s.id });
    if (s.card_amount > 0) cash.addMovement(ctx, { shift_id: shift.id, type: 'refund', method: 'card', amount: -s.card_amount, note: 'Ləğv: qəbz ' + s.receipt_no, ref_type: 'sale', ref_id: s.id });
    db.run("UPDATE sales SET status='void', void_reason=?, voided_at=?, voided_by=? WHERE id=?", [reason, now(ctx), ctx.user && ctx.user.id, s.id]);
    audit(ctx, 'Satış ləğv edildi', `Qəbz ${s.receipt_no}: ${(s.total / 100).toFixed(2)} AZN. Səbəb: ${reason}`);
    return getSale(ctx, s.id);
  });
}

module.exports = { KIND_NAMES, METHOD_NAMES, nextReceiptNo, checkout, previewTableBill, getSale, list, voidSale, fmtDuration };
