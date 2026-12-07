'use strict';
/** Kassa: növbə (smena) açılışı/bağlanışı, mədaxil, məxaric, xərclər */
const { fail, now, int, str, audit } = require('./core');

const MOVE_TYPES = {
  opening: 'Kassa açılışı', sale: 'Satış', deposit: 'Kassaya pul əlavəsi', withdraw: 'Kassadan pul çıxarışı',
  expense: 'Xərc', purchase: 'Mal alışı', refund: 'Geri qaytarma'
};

function currentShift(ctx) {
  return ctx.db.get("SELECT * FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1");
}

function requireOpenShift(ctx) {
  const s = currentShift(ctx);
  if (!s) fail('Kassa açılmayıb. Əvvəlcə "Kassa" bölməsindən kassanı açın', 'NO_SHIFT');
  return s;
}

function addMovement(ctx, m) {
  const u = ctx.user || {};
  return ctx.db.run(`INSERT INTO cash_movements (shift_id, type, method, amount, category, note, ref_type, ref_id, user_id, user_name, created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  [m.shift_id || null, m.type, m.method || 'cash', m.amount, m.category || null, m.note || null, m.ref_type || null,
    m.ref_id || null, u.id || null, u.full_name || u.username || null, now(ctx)]).lastId;
}

/** Növbənin xülasəsi: gözlənilən nağd qalıq və s. */
function shiftSummary(ctx, shiftId) {
  const { db } = ctx;
  const s = db.get('SELECT sh.*, u1.full_name AS opened_by_name, u2.full_name AS closed_by_name FROM shifts sh LEFT JOIN users u1 ON u1.id=sh.opened_by LEFT JOIN users u2 ON u2.id=sh.closed_by WHERE sh.id = ?', [shiftId]);
  if (!s) fail('Növbə tapılmadı');
  const sum = (where, p = []) => db.value(`SELECT COALESCE(SUM(amount),0) FROM cash_movements WHERE shift_id = ? AND ${where}`, [shiftId, ...p]) || 0;
  const r = {
    shift: s,
    opening: sum("type = 'opening'"),
    cash_sales: sum("type = 'sale' AND method = 'cash'"),
    card_sales: sum("type = 'sale' AND method = 'card'"),
    deposits: sum("type = 'deposit'"),
    withdrawals: -sum("type = 'withdraw'"),
    expenses_cash: -sum("type IN ('expense','purchase') AND method = 'cash'"),
    expenses_other: -sum("type IN ('expense','purchase') AND method != 'cash'"),
    refunds_cash: -sum("type = 'refund' AND method = 'cash'"),
    refunds_card: -sum("type = 'refund' AND method = 'card'")
  };
  r.expected_cash = sum("method = 'cash'");
  const sales = db.get(`SELECT COUNT(*) AS cnt, COALESCE(SUM(total),0) AS total, COALESCE(SUM(discount),0) AS discount
    FROM sales WHERE shift_id = ? AND status = 'completed'`, [shiftId]);
  r.sales_count = sales.cnt;
  r.sales_total = sales.total;
  r.discount_total = sales.discount;
  r.by_kind = db.all(`SELECT si.kind, COALESCE(SUM(si.total),0) AS total FROM sale_items si JOIN sales sa ON sa.id = si.sale_id
    WHERE sa.shift_id = ? AND sa.status = 'completed' GROUP BY si.kind`, [shiftId]);
  return r;
}

function status(ctx) {
  const s = currentShift(ctx);
  return { shift: s, summary: s ? shiftSummary(ctx, s.id) : null };
}

function openShift(ctx, { opening_amount, note }) {
  const { db } = ctx;
  const amount = int(opening_amount || 0, 'Açılış məbləği', { min: 0 });
  return db.tx(() => {
    if (currentShift(ctx)) fail('Kassa artıq açıqdır');
    const r = db.run("INSERT INTO shifts (status, opened_at, opened_by, opening_amount, note) VALUES ('open', ?, ?, ?, ?)",
      [now(ctx), ctx.user && ctx.user.id, amount, str(note, 'Qeyd', { max: 300 })]);
    addMovement(ctx, { shift_id: r.lastId, type: 'opening', method: 'cash', amount, note: 'Kassa açılışı' });
    audit(ctx, 'Kassa açıldı', `Açılış məbləği: ${(amount / 100).toFixed(2)} AZN`);
    return status(ctx);
  });
}

function closeShift(ctx, { counted_amount, note }) {
  const { db } = ctx;
  const counted = int(counted_amount, 'Sayılmış məbləğ', { min: 0 });
  return db.tx(() => {
    const s = requireOpenShift(ctx);
    const sum = shiftSummary(ctx, s.id);
    const diff = counted - sum.expected_cash;
    db.run("UPDATE shifts SET status='closed', closed_at=?, closed_by=?, expected_amount=?, counted_amount=?, difference=?, note=TRIM(COALESCE(note,'') || ' ' || ?) WHERE id=?",
      [now(ctx), ctx.user && ctx.user.id, sum.expected_cash, counted, diff, str(note, 'Qeyd', { max: 300 }), s.id]);
    audit(ctx, 'Kassa bağlandı', `Gözlənilən: ${(sum.expected_cash / 100).toFixed(2)}, sayılan: ${(counted / 100).toFixed(2)}, fərq: ${(diff / 100).toFixed(2)} AZN`);
    return shiftSummary(ctx, s.id);
  });
}

function deposit(ctx, { amount, note }) {
  const a = int(amount, 'Məbləğ', { min: 1 });
  return ctx.db.tx(() => {
    const s = requireOpenShift(ctx);
    addMovement(ctx, { shift_id: s.id, type: 'deposit', method: 'cash', amount: a, note: str(note, 'Qeyd', { max: 300 }) });
    audit(ctx, 'Kassaya pul əlavə edildi', `${(a / 100).toFixed(2)} AZN. ${note || ''}`);
    return status(ctx);
  });
}

function withdraw(ctx, { amount, note }) {
  const a = int(amount, 'Məbləğ', { min: 1 });
  return ctx.db.tx(() => {
    const s = requireOpenShift(ctx);
    const sum = shiftSummary(ctx, s.id);
    if (a > sum.expected_cash) fail(`Kassada kifayət qədər nağd pul yoxdur. Qalıq: ${(sum.expected_cash / 100).toFixed(2)} AZN`);
    addMovement(ctx, { shift_id: s.id, type: 'withdraw', method: 'cash', amount: -a, note: str(note, 'Səbəb', { required: true, max: 300 }) });
    audit(ctx, 'Kassadan pul çıxarıldı', `${(a / 100).toFixed(2)} AZN. ${note || ''}`);
    return status(ctx);
  });
}

function expense(ctx, { amount, category, note, method }) {
  const a = int(amount, 'Məbləğ', { min: 1 });
  const cat = str(category, 'Xərc kateqoriyası', { required: true, max: 60 });
  const m = method === 'card' || method === 'bank' ? method : 'cash';
  return ctx.db.tx(() => {
    const s = m === 'cash' ? requireOpenShift(ctx) : currentShift(ctx);
    if (m === 'cash') {
      const sum = shiftSummary(ctx, s.id);
      if (a > sum.expected_cash) fail(`Kassada kifayət qədər nağd pul yoxdur. Qalıq: ${(sum.expected_cash / 100).toFixed(2)} AZN`);
    }
    addMovement(ctx, { shift_id: s ? s.id : null, type: 'expense', method: m, amount: -a, category: cat, note: str(note, 'Qeyd', { max: 300 }) });
    audit(ctx, 'Xərc', `${cat}: ${(a / 100).toFixed(2)} AZN (${m === 'cash' ? 'nağd' : m === 'card' ? 'kart' : 'bank'}). ${note || ''}`);
    return status(ctx);
  });
}

function movements(ctx, { shift_id, from, to, type, limit } = {}) {
  let sql = 'SELECT * FROM cash_movements WHERE 1=1';
  const p = [];
  if (shift_id) { sql += ' AND shift_id = ?'; p.push(shift_id); }
  if (from) { sql += ' AND created_at >= ?'; p.push(from); }
  if (to) { sql += ' AND created_at < ?'; p.push(to); }
  if (type) {
    const types = Array.isArray(type) ? type : [type];
    sql += ` AND type IN (${types.map(() => '?').join(',')})`;
    p.push(...types);
  }
  return ctx.db.all(sql + ' ORDER BY id DESC LIMIT ' + Math.min(5000, Number(limit) || 1000), p);
}

function listShifts(ctx, { limit } = {}) {
  return ctx.db.all(`SELECT sh.*, u1.full_name AS opened_by_name, u2.full_name AS closed_by_name,
      (SELECT COALESCE(SUM(total),0) FROM sales WHERE shift_id = sh.id AND status='completed') AS sales_total
    FROM shifts sh LEFT JOIN users u1 ON u1.id=sh.opened_by LEFT JOIN users u2 ON u2.id=sh.closed_by
    ORDER BY sh.id DESC LIMIT ` + Math.min(1000, Number(limit) || 100));
}

function expenseCategories(ctx) {
  const used = ctx.db.all("SELECT DISTINCT category FROM cash_movements WHERE type='expense' AND category IS NOT NULL ORDER BY category").map(r => r.category);
  const base = ['İcarə', 'Kommunal (işıq, su, qaz)', 'İnternet', 'Maaş', 'Təmir', 'Təsərrüfat malları', 'Nəqliyyat', 'Vergi', 'Digər'];
  return Array.from(new Set([...base, ...used]));
}

module.exports = {
  MOVE_TYPES, currentShift, requireOpenShift, addMovement, shiftSummary, status, openShift, closeShift,
  deposit, withdraw, expense, movements, listShifts, expenseCategories
};
