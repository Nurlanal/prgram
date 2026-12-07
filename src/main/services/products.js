'use strict';
/** Kateqoriyalar, təchizatçılar, məhsullar və anbar hərəkətləri */
const { fail, now, int, num, str, audit, getSetting } = require('./core');

const KINDS = { menu: 'Menyu', accessory: 'Aksesuar', other: 'Digər' };
const MOVE_TYPES = {
  in: 'Mədaxil (alış)', out: 'Məxaric', sale: 'Satış', return: 'Qaytarma', adjust: 'İnventarizasiya düzəlişi'
};

/* ---------------- Kateqoriyalar ---------------- */
function listCategories(ctx, { kind, all } = {}) {
  let sql = 'SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id AND p.active=1) AS product_count FROM categories c WHERE 1=1';
  const p = [];
  if (!all) sql += ' AND c.active = 1';
  if (kind) { sql += ' AND c.kind = ?'; p.push(kind); }
  return ctx.db.all(sql + ' ORDER BY c.kind, c.sort, c.name', p);
}

function saveCategory(ctx, data) {
  const { db } = ctx;
  const name = str(data.name, 'Kateqoriya adı', { required: true, max: 60 });
  const kind = KINDS[data.kind] ? data.kind : 'menu';
  const sort = int(data.sort || 0, 'Sıra', { min: 0 });
  return db.tx(() => {
    if (data.id) {
      db.run('UPDATE categories SET name=?, kind=?, sort=? WHERE id=?', [name, kind, sort, data.id]);
      audit(ctx, 'Kateqoriya redaktəsi', name);
      return db.get('SELECT * FROM categories WHERE id=?', [data.id]);
    }
    const r = db.run('INSERT INTO categories (name, kind, sort, active) VALUES (?,?,?,1)', [name, kind, sort]);
    audit(ctx, 'Yeni kateqoriya', `${name} (${KINDS[kind]})`);
    return db.get('SELECT * FROM categories WHERE id=?', [r.lastId]);
  });
}

function removeCategory(ctx, id) {
  const { db } = ctx;
  return db.tx(() => {
    const c = db.get('SELECT * FROM categories WHERE id=?', [id]);
    if (!c) fail('Kateqoriya tapılmadı');
    const cnt = db.value('SELECT COUNT(*) FROM products WHERE category_id=? AND active=1', [id]);
    if (cnt > 0) fail(`Bu kateqoriyada ${cnt} məhsul var. Əvvəlcə məhsulları başqa kateqoriyaya keçirin`);
    db.run('UPDATE categories SET active=0 WHERE id=?', [id]);
    audit(ctx, 'Kateqoriya silindi', c.name);
    return true;
  });
}

/* ---------------- Təchizatçılar ---------------- */
function listSuppliers(ctx) {
  return ctx.db.all(`SELECT s.*,
      (SELECT COALESCE(SUM(total_cost),0) FROM stock_movements m WHERE m.supplier_id = s.id AND m.type='in') AS total_purchases,
      (SELECT MAX(created_at) FROM stock_movements m WHERE m.supplier_id = s.id AND m.type='in') AS last_purchase
    FROM suppliers s WHERE s.active = 1 ORDER BY s.name`);
}

function saveSupplier(ctx, data) {
  const { db } = ctx;
  const name = str(data.name, 'Təchizatçının adı', { required: true, max: 100 });
  const phone = str(data.phone, 'Telefon', { max: 40 });
  const address = str(data.address, 'Ünvan', { max: 200 });
  const note = str(data.note, 'Qeyd', { max: 300 });
  return db.tx(() => {
    if (data.id) {
      db.run('UPDATE suppliers SET name=?, phone=?, address=?, note=? WHERE id=?', [name, phone, address, note, data.id]);
      audit(ctx, 'Təchizatçı redaktəsi', name);
      return db.get('SELECT * FROM suppliers WHERE id=?', [data.id]);
    }
    const r = db.run('INSERT INTO suppliers (name, phone, address, note, active, created_at) VALUES (?,?,?,?,1,?)', [name, phone, address, note, now(ctx)]);
    audit(ctx, 'Yeni təchizatçı', name);
    return db.get('SELECT * FROM suppliers WHERE id=?', [r.lastId]);
  });
}

function removeSupplier(ctx, id) {
  const s = ctx.db.get('SELECT * FROM suppliers WHERE id=?', [id]);
  if (!s) fail('Təchizatçı tapılmadı');
  ctx.db.run('UPDATE suppliers SET active=0 WHERE id=?', [id]);
  audit(ctx, 'Təchizatçı silindi', s.name);
  return true;
}

/* ---------------- Məhsullar ---------------- */
const PRODUCT_SELECT = `SELECT p.*, c.name AS category_name, s.name AS supplier_name
  FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN suppliers s ON s.id = p.supplier_id`;

function listProducts(ctx, { kind, category_id, search, low, include_inactive } = {}) {
  let sql = PRODUCT_SELECT + ' WHERE 1=1';
  const p = [];
  if (!include_inactive) sql += ' AND p.active = 1';
  if (kind) { sql += ' AND p.kind = ?'; p.push(kind); }
  if (category_id) { sql += ' AND p.category_id = ?'; p.push(category_id); }
  if (search) { sql += ' AND (p.name LIKE ? OR p.barcode = ?)'; p.push('%' + search + '%', search); }
  if (low) sql += ' AND p.track_stock = 1 AND p.stock <= p.min_stock';
  return ctx.db.all(sql + ' ORDER BY p.kind, c.sort, c.name, p.name', p);
}

function getProduct(ctx, id) {
  const p = ctx.db.get(PRODUCT_SELECT + ' WHERE p.id = ?', [id]);
  if (!p) fail('Məhsul tapılmadı');
  return p;
}

function findByBarcode(ctx, code) {
  code = String(code || '').trim();
  if (!code) return null;
  return ctx.db.get(PRODUCT_SELECT + ' WHERE p.barcode = ? AND p.active = 1', [code]);
}

function saveProduct(ctx, data) {
  const { db } = ctx;
  const name = str(data.name, 'Məhsulun adı', { required: true, max: 120 });
  const kind = KINDS[data.kind] ? data.kind : 'menu';
  const category_id = data.category_id ? int(data.category_id, 'Kateqoriya') : null;
  const barcode = str(data.barcode, 'Barkod', { max: 64 }) || null;
  const cost_price = int(data.cost_price || 0, 'Alış qiyməti', { min: 0 });
  const sale_price = int(data.sale_price, 'Satış qiyməti', { min: 0 });
  const min_stock = num(data.min_stock || 0, 'Minimum stok', { min: 0 });
  const track_stock = data.track_stock === undefined ? 1 : (data.track_stock ? 1 : 0);
  const unit = str(data.unit || 'ədəd', 'Vahid', { max: 20 }) || 'ədəd';
  const supplier_id = data.supplier_id ? int(data.supplier_id, 'Təchizatçı') : null;
  const image = data.image === undefined ? undefined : (str(data.image, 'Şəkil', { max: 200 }) || null);
  const ts = now(ctx);
  return db.tx(() => {
    if (barcode) {
      const dup = db.get('SELECT name FROM products WHERE barcode = ? AND active = 1 AND id != ?', [barcode, data.id || 0]);
      if (dup) fail(`Bu barkod artıq "${dup.name}" məhsuluna aiddir`);
    }
    if (data.id) {
      const old = getProduct(ctx, data.id);
      db.run(`UPDATE products SET name=?, kind=?, category_id=?, barcode=?, cost_price=?, sale_price=?, min_stock=?,
        track_stock=?, unit=?, supplier_id=?, image=?, updated_at=? WHERE id=?`,
        [name, kind, category_id, barcode, cost_price, sale_price, min_stock, track_stock, unit, supplier_id,
          image === undefined ? old.image : image, ts, data.id]);
      const changes = [];
      if (old.sale_price !== sale_price) changes.push(`satış qiyməti ${(old.sale_price / 100).toFixed(2)} → ${(sale_price / 100).toFixed(2)}`);
      if (old.cost_price !== cost_price) changes.push(`alış qiyməti ${(old.cost_price / 100).toFixed(2)} → ${(cost_price / 100).toFixed(2)}`);
      audit(ctx, 'Məhsul redaktəsi', name + (changes.length ? ': ' + changes.join(', ') : ''));
      return getProduct(ctx, data.id);
    }
    const r = db.run(`INSERT INTO products (name, kind, category_id, barcode, cost_price, sale_price, stock, min_stock, track_stock,
      unit, supplier_id, image, active, created_at, updated_at) VALUES (?,?,?,?,?,?,0,?,?,?,?,?,1,?,?)`,
    [name, kind, category_id, barcode, cost_price, sale_price, min_stock, track_stock, unit, supplier_id, image || null, ts, ts]);
    const initial = num(data.initial_stock || 0, 'İlkin say', { min: 0 });
    if (initial > 0) {
      moveStock(ctx, r.lastId, initial, 'in', { unit_cost: cost_price, supplier_id, note: 'İlkin qalıq' });
    }
    audit(ctx, 'Yeni məhsul', `${name} (${KINDS[kind]}), ${(sale_price / 100).toFixed(2)} AZN`);
    return getProduct(ctx, r.lastId);
  });
}

function removeProduct(ctx, id) {
  const { db } = ctx;
  return db.tx(() => {
    const p = getProduct(ctx, id);
    const inOrders = db.value("SELECT COUNT(*) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=? AND o.status IN ('open','held')", [id]);
    if (inOrders) fail('Bu məhsul açıq sifarişlərdə var. Əvvəlcə sifarişləri bağlayın');
    db.run('UPDATE products SET active = 0, barcode = NULL, updated_at = ? WHERE id = ?', [now(ctx), id]);
    audit(ctx, 'Məhsul silindi', p.name);
    return true;
  });
}

/**
 * Anbar qalığını dəyişir və hərəkəti qeyd edir.
 * qty müsbət – anbara giriş, mənfi – çıxış.
 */
function moveStock(ctx, productId, qty, type, opts = {}) {
  const { db } = ctx;
  const p = db.get('SELECT * FROM products WHERE id = ?', [productId]);
  if (!p) fail('Məhsul tapılmadı');
  if (!p.track_stock && type !== 'in' && type !== 'adjust') return p.stock;
  qty = Math.round(qty * 1000) / 1000;
  if (qty === 0) return p.stock;
  const allowNegative = !!getSetting(db, 'allow_negative_stock', false);
  const after = Math.round((p.stock + qty) * 1000) / 1000;
  if (qty < 0 && after < 0 && !allowNegative) {
    fail(`"${p.name}" anbarda kifayət qədər yoxdur. Qalıq: ${p.stock} ${p.unit}`, 'NO_STOCK');
  }
  const unitCost = opts.unit_cost !== undefined && opts.unit_cost !== null ? opts.unit_cost : p.cost_price;
  let newCost = p.cost_price;
  if (type === 'in' && qty > 0) {
    // Orta çəkili maya dəyəri
    const base = Math.max(0, p.stock);
    newCost = base + qty > 0 ? Math.round((base * p.cost_price + qty * unitCost) / (base + qty)) : unitCost;
  }
  db.run('UPDATE products SET stock = ?, cost_price = ?, updated_at = ? WHERE id = ?', [after, newCost, now(ctx), productId]);
  db.run(`INSERT INTO stock_movements (product_id, type, qty, unit_cost, total_cost, stock_after, supplier_id, ref_type, ref_id, note, user_id, created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
  [productId, type, qty, unitCost, Math.round(Math.abs(qty) * unitCost), after, opts.supplier_id || null,
    opts.ref_type || null, opts.ref_id || null, opts.note || null, ctx.user && ctx.user.id, now(ctx)]);
  return after;
}

/** Anbara mal daxil etmək (alış) */
function stockIn(ctx, data) {
  const { db } = ctx;
  const product_id = int(data.product_id, 'Məhsul');
  const qty = num(data.qty, 'Say', { min: 0.001 });
  const unit_cost = int(data.unit_cost, 'Alış qiyməti', { min: 0 });
  const supplier_id = data.supplier_id ? int(data.supplier_id, 'Təchizatçı') : null;
  const note = str(data.note, 'Qeyd', { max: 300 });
  return db.tx(() => {
    const p = getProduct(ctx, product_id);
    if (!p.track_stock) fail('Bu məhsul üçün anbar uçotu aparılmır');
    moveStock(ctx, product_id, qty, 'in', { unit_cost, supplier_id, note });
    const total = Math.round(qty * unit_cost);
    if (data.pay_from_cash && total > 0) {
      const cash = require('./cash');
      const shift = cash.requireOpenShift(ctx);
      cash.addMovement(ctx, { shift_id: shift.id, type: 'purchase', method: 'cash', amount: -total, category: 'Mal alışı', note: `${p.name} × ${qty}`, ref_type: 'stock', ref_id: product_id });
    }
    audit(ctx, 'Anbara mədaxil', `${p.name}: +${qty} ${p.unit}, ${(unit_cost / 100).toFixed(2)} AZN/vahid${data.pay_from_cash ? ' (kassadan ödənildi)' : ''}`);
    return getProduct(ctx, product_id);
  });
}

/** Anbardan mal çıxarmaq (xarab olma, istifadə, itki və s.) */
function stockOut(ctx, data) {
  const { db } = ctx;
  const product_id = int(data.product_id, 'Məhsul');
  const qty = num(data.qty, 'Say', { min: 0.001 });
  const note = str(data.note, 'Səbəb', { required: true, max: 300 });
  return db.tx(() => {
    const p = getProduct(ctx, product_id);
    if (!p.track_stock) fail('Bu məhsul üçün anbar uçotu aparılmır');
    moveStock(ctx, product_id, -qty, 'out', { note });
    audit(ctx, 'Anbardan məxaric', `${p.name}: -${qty} ${p.unit}. Səbəb: ${note}`);
    return getProduct(ctx, product_id);
  });
}

/** İnventarizasiya: faktiki sayı daxil edilir, fərq düzəliş kimi yazılır */
function stockAdjust(ctx, data) {
  const { db } = ctx;
  const product_id = int(data.product_id, 'Məhsul');
  const actual = num(data.actual, 'Faktiki say', { min: 0 });
  return db.tx(() => {
    const p = getProduct(ctx, product_id);
    const diff = Math.round((actual - p.stock) * 1000) / 1000;
    if (diff !== 0) {
      moveStock(ctx, product_id, diff, 'adjust', { note: str(data.note, 'Qeyd', { max: 300 }) || 'İnventarizasiya' });
      audit(ctx, 'İnventarizasiya', `${p.name}: ${p.stock} → ${actual}`);
    }
    return getProduct(ctx, product_id);
  });
}

function movements(ctx, { product_id, type, from, to, limit } = {}) {
  let sql = `SELECT m.*, p.name AS product_name, p.unit, s.name AS supplier_name, u.full_name AS user_name
    FROM stock_movements m JOIN products p ON p.id = m.product_id
    LEFT JOIN suppliers s ON s.id = m.supplier_id LEFT JOIN users u ON u.id = m.user_id WHERE 1=1`;
  const p = [];
  if (product_id) { sql += ' AND m.product_id = ?'; p.push(product_id); }
  if (type) { sql += ' AND m.type = ?'; p.push(type); }
  if (from) { sql += ' AND m.created_at >= ?'; p.push(from); }
  if (to) { sql += ' AND m.created_at < ?'; p.push(to); }
  sql += ' ORDER BY m.id DESC LIMIT ' + Math.min(5000, Number(limit) || 500);
  return ctx.db.all(sql, p);
}

function summary(ctx) {
  const { db } = ctx;
  return db.get(`SELECT
      COUNT(*) AS product_count,
      COALESCE(SUM(CASE WHEN track_stock=1 AND stock > 0 THEN stock * cost_price ELSE 0 END),0) AS stock_cost_value,
      COALESCE(SUM(CASE WHEN track_stock=1 AND stock > 0 THEN stock * sale_price ELSE 0 END),0) AS stock_sale_value,
      COALESCE(SUM(CASE WHEN track_stock=1 AND stock <= min_stock THEN 1 ELSE 0 END),0) AS low_count,
      COALESCE(SUM(CASE WHEN track_stock=1 AND stock <= 0 THEN 1 ELSE 0 END),0) AS out_count
    FROM products WHERE active = 1`);
}

/** Məhsul üzrə qazanc (satışlardan) */
function productProfit(ctx, { from, to } = {}) {
  const p = [];
  let where = "s.status = 'completed' AND si.product_id IS NOT NULL";
  if (from) { where += ' AND s.created_at >= ?'; p.push(from); }
  if (to) { where += ' AND s.created_at < ?'; p.push(to); }
  return ctx.db.all(`SELECT si.product_id, si.name, si.kind, SUM(si.qty) AS qty, SUM(si.total) AS revenue,
      SUM(ROUND(si.qty * si.unit_cost)) AS cost, SUM(si.total) - SUM(ROUND(si.qty * si.unit_cost)) AS profit
    FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE ${where}
    GROUP BY si.product_id ORDER BY profit DESC`, p);
}

module.exports = {
  KINDS, MOVE_TYPES, listCategories, saveCategory, removeCategory, listSuppliers, saveSupplier, removeSupplier,
  listProducts, getProduct, findByBarcode, saveProduct, removeProduct, moveStock, stockIn, stockOut, stockAdjust,
  movements, summary, productProfit
};
