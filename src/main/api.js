'use strict';
/**
 * API marşrutları. Hər marşrut üçün tələb olunan səlahiyyət burada müəyyən edilir və
 * renderer-dən gələn bütün çağırışlar əsas prosesdə yoxlanılır (kassir icazəsiz əməliyyat edə bilməz).
 */
const { AppError, fail } = require('./services/core');
const auth = require('./services/auth');
const tables = require('./services/tables');
const products = require('./services/products');
const orders = require('./services/orders');
const sales = require('./services/sales');
const cash = require('./services/cash');
const printsvc = require('./services/printsvc');
const reports = require('./services/reports');
const settings = require('./services/settings');
const { PERMISSIONS, ROLE_PRESETS, ROLE_NAMES, hasPerm } = require('../shared/permissions');

const PUBLIC = Symbol('public');
const ANY = null; // istənilən daxil olmuş istifadəçi

function anyOf(...perms) { return { any: perms }; }

const routes = {
  // --- Giriş və quraşdırma ---
  'app:status': [PUBLIC, (ctx) => ({ setup_done: auth.isSetupDone(ctx.db), user: ctx.session.user, theme: settings.get(ctx, 'theme'), business_name: settings.get(ctx, 'business_name') })],
  'auth:setup': [PUBLIC, (ctx, a) => { const u = auth.setup(ctx, a); ctx.session.user = u; return u; }],
  'auth:login': [PUBLIC, (ctx, a) => { const u = auth.login(ctx, a); ctx.session.user = u; return u; }],
  'auth:users': [PUBLIC, (ctx) => auth.loginNames(ctx)],
  'auth:logout': [ANY, (ctx) => { require('./services/core').audit(ctx, 'Çıxış', 'Sistemdən çıxdı'); ctx.session.user = null; return true; }],
  'auth:changePassword': [ANY, (ctx, a) => auth.changeOwnPassword(ctx, a)],
  'auth:meta': [ANY, () => ({ permissions: PERMISSIONS, presets: ROLE_PRESETS, roles: ROLE_NAMES })],

  'users:list': ['users', (ctx) => auth.listUsers(ctx)],
  'users:save': ['users', (ctx, a) => auth.saveUser(ctx, a)],

  // --- Parametrlər ---
  'settings:get': [ANY, (ctx) => settings.getAll(ctx)],
  'settings:save': ['settings', (ctx, a) => settings.save(ctx, a)],
  'settings:theme': [ANY, (ctx, a) => settings.setTheme(ctx, a.theme)],

  // --- İdarə paneli ---
  'dashboard': [ANY, (ctx) => reports.dashboard(ctx)],

  // --- Masalar ---
  'tables:list': [ANY, (ctx) => tables.list(ctx)],
  'tables:get': [ANY, (ctx, a) => tables.get(ctx, a.id)],
  'tables:save': ['tables.manage', (ctx, a) => tables.save(ctx, a)],
  'tables:remove': ['tables.manage', (ctx, a) => tables.remove(ctx, a.id)],
  'tables:start': ['tables.operate', (ctx, a) => tables.start(ctx, a.id)],
  'tables:pause': ['tables.operate', (ctx, a) => tables.pause(ctx, a.id)],
  'tables:resume': ['tables.operate', (ctx, a) => tables.resume(ctx, a.id)],
  'tables:stop': ['tables.operate', (ctx, a) => tables.stop(ctx, a.id)],
  'tables:move': ['tables.operate', (ctx, a) => tables.move(ctx, a)],
  'tables:cancel': ['sales.void', (ctx, a) => tables.cancelSession(ctx, a)],
  'tables:bill': [anyOf('sales', 'tables.operate'), (ctx, a) => sales.previewTableBill(ctx, a.id)],

  // --- Kateqoriyalar, təchizatçılar, məhsullar, anbar ---
  'categories:list': [ANY, (ctx, a) => products.listCategories(ctx, a || {})],
  'categories:save': [anyOf('settings', 'stock.manage'), (ctx, a) => products.saveCategory(ctx, a)],
  'categories:remove': [anyOf('settings', 'stock.manage'), (ctx, a) => products.removeCategory(ctx, a.id)],
  'suppliers:list': [anyOf('stock.view', 'stock.manage'), (ctx) => products.listSuppliers(ctx)],
  'suppliers:save': ['stock.manage', (ctx, a) => products.saveSupplier(ctx, a)],
  'suppliers:remove': ['stock.manage', (ctx, a) => products.removeSupplier(ctx, a.id)],
  'products:list': [ANY, (ctx, a) => products.listProducts(ctx, a || {})],
  'products:get': [ANY, (ctx, a) => products.getProduct(ctx, a.id)],
  'products:barcode': [ANY, (ctx, a) => products.findByBarcode(ctx, a.code)],
  'products:save': ['stock.manage', (ctx, a) => products.saveProduct(ctx, a)],
  'products:remove': ['stock.manage', (ctx, a) => products.removeProduct(ctx, a.id)],
  'stock:in': ['stock.manage', (ctx, a) => products.stockIn(ctx, a)],
  'stock:out': ['stock.manage', (ctx, a) => products.stockOut(ctx, a)],
  'stock:adjust': ['stock.manage', (ctx, a) => products.stockAdjust(ctx, a)],
  'stock:movements': [anyOf('stock.view', 'stock.manage'), (ctx, a) => products.movements(ctx, a || {})],
  'stock:summary': [anyOf('stock.view', 'stock.manage'), (ctx) => products.summary(ctx)],
  'stock:profit': [anyOf('reports', 'stock.manage'), (ctx, a) => products.productProfit(ctx, a || {})],

  // --- Sifarişlər ---
  'orders:list': [anyOf('orders', 'sales'), (ctx, a) => orders.list(ctx, a || {})],
  'orders:get': [anyOf('orders', 'sales'), (ctx, a) => orders.getOrder(ctx, a.id)],
  'orders:create': ['orders', (ctx, a) => orders.create(ctx, a || {})],
  'orders:addItem': ['orders', (ctx, a) => orders.addItem(ctx, a)],
  'orders:setQty': ['orders', (ctx, a) => orders.setItemQty(ctx, a)],
  'orders:removeItem': ['orders', (ctx, a) => orders.removeItem(ctx, a)],
  'orders:setStatus': ['orders', (ctx, a) => orders.setStatus(ctx, a)],
  'orders:cancel': ['orders', (ctx, a) => orders.cancel(ctx, a)],
  'orders:fromCart': ['orders', (ctx, a) => orders.createFromCart(ctx, a)],
  'orders:markSent': ['orders', (ctx, a) => orders.markSentToKitchen(ctx, a)],

  // --- Satış ---
  'sales:checkout': ['sales', (ctx, a) => {
    if (a && a.source === 'print' && !hasPerm(ctx.session.user, 'print') && !hasPerm(ctx.session.user, 'sales')) fail('Səlahiyyət yoxdur');
    return sales.checkout(ctx, a);
  }],
  'sales:list': [anyOf('sales', 'reports'), (ctx, a) => sales.list(ctx, a || {})],
  'sales:get': [anyOf('sales', 'reports'), (ctx, a) => sales.getSale(ctx, a.id)],
  'sales:void': ['sales.void', (ctx, a) => sales.voidSale(ctx, a)],

  // --- Kassa ---
  'cash:status': [ANY, (ctx) => cash.status(ctx)],
  'cash:open': ['cash', (ctx, a) => cash.openShift(ctx, a)],
  'cash:close': ['cash', (ctx, a) => cash.closeShift(ctx, a)],
  'cash:deposit': ['cash', (ctx, a) => cash.deposit(ctx, a)],
  'cash:withdraw': ['cash', (ctx, a) => cash.withdraw(ctx, a)],
  'cash:expense': ['expenses', (ctx, a) => cash.expense(ctx, a)],
  'cash:movements': [anyOf('cash', 'reports', 'expenses'), (ctx, a) => cash.movements(ctx, a || {})],
  'cash:shifts': [anyOf('cash', 'reports'), (ctx, a) => cash.listShifts(ctx, a || {})],
  'cash:shiftSummary': [anyOf('cash', 'reports'), (ctx, a) => cash.shiftSummary(ctx, a.id)],
  'cash:expenseCategories': [ANY, (ctx) => cash.expenseCategories(ctx)],

  // --- Çap xidməti ---
  'print:services': [ANY, (ctx, a) => printsvc.listServices(ctx, a || {})],
  'print:saveService': ['settings', (ctx, a) => printsvc.saveService(ctx, a)],
  'print:removeService': ['settings', (ctx, a) => printsvc.removeService(ctx, a.id)],
  'print:createJob': ['print', (ctx, a) => printsvc.createJob(ctx, a)],
  'print:jobs': ['print', (ctx, a) => printsvc.listJobs(ctx, a || {})],
  'print:markPrinted': ['print', (ctx, a) => printsvc.markPrinted(ctx, a)],
  'print:cancelJob': ['print', (ctx, a) => printsvc.cancelJob(ctx, a)],

  // --- Hesabatlar və tarixçə ---
  'reports:get': ['reports', (ctx, a) => reports.report(ctx, a)],
  'audit:list': ['audit', (ctx, a) => {
    a = a || {};
    let sql = 'SELECT * FROM audit_log WHERE 1=1';
    const p = [];
    if (a.from) { sql += ' AND created_at >= ?'; p.push(a.from); }
    if (a.to) { sql += ' AND created_at < ?'; p.push(a.to); }
    if (a.search) { sql += ' AND (action LIKE ? OR details LIKE ? OR username LIKE ?)'; p.push('%' + a.search + '%', '%' + a.search + '%', '%' + a.search + '%'); }
    return ctx.db.all(sql + ' ORDER BY id DESC LIMIT ' + Math.min(5000, Number(a.limit) || 1000), p);
  }]
};

function checkPerm(perm, user) {
  if (perm === PUBLIC) return;
  if (!user) throw new AppError('Sessiya bitib. Yenidən daxil olun', 'AUTH');
  if (perm === ANY) return;
  if (perm && perm.any) {
    if (!perm.any.some(p => hasPerm(user, p))) throw new AppError('Bu əməliyyat üçün səlahiyyətiniz yoxdur', 'FORBIDDEN');
    return;
  }
  if (!hasPerm(user, perm)) throw new AppError('Bu əməliyyat üçün səlahiyyətiniz yoxdur', 'FORBIDDEN');
}

/** API yaradır. extraRoutes – Electron-a məxsus marşrutlar (çap, backup, ixrac). */
function createApi(db, extraRoutes = {}, opts = {}) {
  const session = { user: null };
  const all = { ...routes, ...extraRoutes };
  async function call(name, args) {
    const r = all[name];
    if (!r) throw new AppError('Naməlum əməliyyat: ' + name);
    const [perm, fn] = r;
    // istifadəçi məlumatlarını (səlahiyyətlər) bazadan təzələ – admin dəyişiklikləri dərhal tətbiq olunsun
    if (session.user) {
      const fresh = db.get('SELECT * FROM users WHERE id = ?', [session.user.id]);
      session.user = fresh && fresh.active ? auth.publicUser(fresh) : null;
    }
    checkPerm(perm, session.user);
    const ctx = { db, session, user: session.user, clock: opts.clock };
    return await fn(ctx, args || {});
  }
  return { call, session, routes: all };
}

module.exports = { createApi, PUBLIC, ANY, anyOf, checkPerm };
