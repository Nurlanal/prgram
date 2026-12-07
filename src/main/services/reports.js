'use strict';
/** İdarə paneli və hesabatlar */
const { now, startOfDay, dayKey } = require('./core');
const cash = require('./cash');
const products = require('./products');

function kindTotals(db, from, to) {
  const rows = db.all(`SELECT si.kind, COALESCE(SUM(si.total),0) AS total, COALESCE(SUM(ROUND(si.qty*si.unit_cost)),0) AS cost, COALESCE(SUM(si.qty),0) AS qty
    FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE s.status='completed' AND s.created_at >= ? AND s.created_at < ? GROUP BY si.kind`, [from, to]);
  const out = { ps: 0, menu: 0, accessory: 0, print: 0, other: 0 };
  const cost = { ps: 0, menu: 0, accessory: 0, print: 0, other: 0 };
  for (const r of rows) { out[r.kind] = r.total; cost[r.kind] = r.cost; }
  return { revenue: out, cost };
}

/** Əsas maliyyə göstəriciləri */
function financials(db, from, to) {
  const s = db.get(`SELECT COUNT(*) AS cnt, COALESCE(SUM(total),0) AS total, COALESCE(SUM(subtotal),0) AS subtotal,
      COALESCE(SUM(discount),0) AS discount, COALESCE(SUM(cost_total),0) AS cost, COALESCE(SUM(cash_amount),0) AS cash,
      COALESCE(SUM(card_amount),0) AS card
    FROM sales WHERE status='completed' AND created_at >= ? AND created_at < ?`, [from, to]);
  const expenses = -(db.value("SELECT COALESCE(SUM(amount),0) FROM cash_movements WHERE type='expense' AND created_at >= ? AND created_at < ?", [from, to]) || 0);
  const purchases = db.value("SELECT COALESCE(SUM(total_cost),0) FROM stock_movements WHERE type='in' AND created_at >= ? AND created_at < ?", [from, to]) || 0;
  const voids = db.get("SELECT COUNT(*) AS cnt, COALESCE(SUM(total),0) AS total FROM sales WHERE status='void' AND voided_at >= ? AND voided_at < ?", [from, to]);
  const k = kindTotals(db, from, to);
  const grossProfit = s.total - s.cost;
  return {
    sales_count: s.cnt, total_sales: s.total, subtotal: s.subtotal, discount: s.discount, cost_of_goods: s.cost,
    cash: s.cash, card: s.card, expenses, purchases, gross_profit: grossProfit, net_profit: grossProfit - expenses,
    void_count: voids.cnt, void_total: voids.total, by_kind: k.revenue, cost_by_kind: k.cost
  };
}

function dashboard(ctx) {
  const { db } = ctx;
  const t = now(ctx);
  const from = startOfDay(t);
  const to = startOfDay(from + 86400000 * 1.5); // növbəti günün başlanğıcı (yay/qış saatına davamlı)
  const f = financials(db, from, to);
  const st = cash.status(ctx);
  const tableCounts = db.get(`SELECT COUNT(*) AS total,
      SUM(CASE WHEN status='free' THEN 1 ELSE 0 END) AS free,
      SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active,
      SUM(CASE WHEN status='paused' THEN 1 ELSE 0 END) AS paused,
      SUM(CASE WHEN status='awaiting' THEN 1 ELSE 0 END) AS awaiting
    FROM console_tables WHERE active = 1`);
  const todayOrders = db.get(`SELECT COUNT(*) AS cnt FROM orders WHERE created_at >= ? AND status != 'cancelled'
    AND EXISTS (SELECT 1 FROM order_items WHERE order_id = orders.id)`, [from]);
  const openOrders = db.value("SELECT COUNT(*) FROM orders WHERE status IN ('open','held') AND EXISTS (SELECT 1 FROM order_items WHERE order_id = orders.id)");
  const unpaidPrint = db.get("SELECT COUNT(*) AS cnt, COALESCE(SUM(total),0) AS total FROM print_jobs WHERE payment_status='unpaid'");
  const low = products.listProducts(ctx, { low: true }).slice(0, 12);
  const recentSales = db.all('SELECT id, receipt_no, total, payment_method, source, table_name, status, user_name, created_at FROM sales ORDER BY id DESC LIMIT 8');
  const recentAudit = db.all('SELECT * FROM audit_log ORDER BY id DESC LIMIT 10');
  const hourly = db.all(`SELECT CAST(strftime('%H', created_at/1000, 'unixepoch', 'localtime') AS INTEGER) AS h, SUM(total) AS total
    FROM sales WHERE status='completed' AND created_at >= ? GROUP BY h ORDER BY h`, [from]);
  return {
    date: t, today: f,
    cash_balance: st.summary ? st.summary.expected_cash : null, shift_open: !!st.shift, shift: st.shift,
    tables: tableCounts, today_orders: todayOrders.cnt, open_orders: openOrders, unpaid_print: unpaidPrint,
    low_stock: low, low_stock_count: products.summary(ctx).low_count,
    recent_sales: recentSales, recent_audit: recentAudit, hourly
  };
}

function report(ctx, { from, to }) {
  const { db } = ctx;
  from = Number(from); to = Number(to);
  const f = financials(db, from, to);
  // Günlər üzrə
  const days = [];
  for (let d = startOfDay(from); d < to; d = startOfDay(d + 86400000 * 1.5)) {
    const e = Math.min(to, startOfDay(d + 86400000 * 1.5));
    const x = financials(db, Math.max(d, from), e);
    days.push({ day: dayKey(d), sales_count: x.sales_count, total: x.total_sales, ps: x.by_kind.ps, menu: x.by_kind.menu,
      accessory: x.by_kind.accessory, print: x.by_kind.print, other: x.by_kind.other, expenses: x.expenses, net: x.net_profit });
    if (days.length > 400) break;
  }
  const top = db.all(`SELECT si.name, si.kind, SUM(si.qty) AS qty, SUM(si.total) AS revenue,
      SUM(si.total) - SUM(ROUND(si.qty*si.unit_cost)) AS profit
    FROM sale_items si JOIN sales s ON s.id = si.sale_id
    WHERE s.status='completed' AND si.kind IN ('menu','accessory','other') AND s.created_at >= ? AND s.created_at < ?
    GROUP BY COALESCE(si.product_id, si.name) ORDER BY qty DESC, revenue DESC LIMIT 30`, [from, to]);
  const tableStats = db.all(`SELECT t.name, t.console_type, COUNT(ts.id) AS sessions, COALESCE(SUM(ts.total_ms),0) AS total_ms,
      COALESCE(SUM(ts.amount),0) AS revenue
    FROM console_tables t LEFT JOIN table_sessions ts ON ts.table_id = t.id AND ts.status = 'closed'
      AND ts.started_at >= ? AND ts.started_at < ?
      AND EXISTS (SELECT 1 FROM sales s WHERE s.id = ts.sale_id AND s.status = 'completed')
    WHERE t.active = 1 OR ts.id IS NOT NULL
    GROUP BY t.id ORDER BY revenue DESC`, [from, to]);
  const consoleStats = db.all(`SELECT t.console_type, COUNT(ts.id) AS sessions, COALESCE(SUM(ts.total_ms),0) AS total_ms, COALESCE(SUM(ts.amount),0) AS revenue
    FROM table_sessions ts JOIN console_tables t ON t.id = ts.table_id
    WHERE ts.status='closed' AND ts.started_at >= ? AND ts.started_at < ? GROUP BY t.console_type`, [from, to]);
  const expenses = db.all(`SELECT category, method, COUNT(*) AS cnt, -SUM(amount) AS total FROM cash_movements
    WHERE type='expense' AND created_at >= ? AND created_at < ? GROUP BY category, method ORDER BY total DESC`, [from, to]);
  const expenseList = db.all(`SELECT * FROM cash_movements WHERE type='expense' AND created_at >= ? AND created_at < ? ORDER BY id DESC LIMIT 500`, [from, to]);
  const purchases = db.all(`SELECT m.*, p.name AS product_name, p.unit, s.name AS supplier_name FROM stock_movements m
    JOIN products p ON p.id = m.product_id LEFT JOIN suppliers s ON s.id = m.supplier_id
    WHERE m.type='in' AND m.created_at >= ? AND m.created_at < ? ORDER BY m.id DESC LIMIT 500`, [from, to]);
  const byUser = db.all(`SELECT COALESCE(user_name,'-') AS user_name, COUNT(*) AS cnt, SUM(total) AS total FROM sales
    WHERE status='completed' AND created_at >= ? AND created_at < ? GROUP BY user_id ORDER BY total DESC`, [from, to]);
  const hours = db.all(`SELECT CAST(strftime('%H', started_at/1000, 'unixepoch', 'localtime') AS INTEGER) AS h, COUNT(*) AS sessions
    FROM table_sessions WHERE status='closed' AND started_at >= ? AND started_at < ? GROUP BY h ORDER BY h`, [from, to]);
  return { from, to, summary: f, days, top_products: top, table_stats: tableStats, console_stats: consoleStats,
    expenses, expense_list: expenseList, purchases, by_user: byUser, busy_hours: hours };
}

module.exports = { dashboard, report, financials };
