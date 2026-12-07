'use strict';
/**
 * İşPOS biznes məntiqi testləri (Electron olmadan, Node.js ilə).
 * İşə salmaq: npm test
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { Database } = require('../src/main/db/database');
const { migrate, REQUIRED_TABLES } = require('../src/main/db/schema');
const { seed } = require('../src/main/services/seed');
const { createApi } = require('../src/main/api');
const tablesSvc = require('../src/main/services/tables');

let clockNow = new Date(2026, 11, 7, 12, 0, 0).getTime();
const clock = () => clockNow;
const advance = (ms) => { clockNow += ms; };
const MIN = 60000;

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push([true, name]);
    console.log('  ✔ ' + name);
  } catch (e) {
    results.push([false, name, e]);
    console.log('  ✘ ' + name + '\n      ' + (e.stack || e).toString().split('\n').slice(0, 4).join('\n      '));
  }
}

async function rejects(p, re) {
  let err = null;
  try { await p; } catch (e) { err = e; }
  assert.ok(err, 'Xəta gözlənilirdi');
  if (re) assert.match(err.message, re);
  return err;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ispos-test-'));
  const file = path.join(dir, 'ispos.db');
  let db = await Database.open(file);
  migrate(db);
  seed(db);
  let api = createApi(db, {}, { clock });
  const call = (n, a) => api.call(n, a);

  console.log('\nQuraşdırma və giriş');
  await test('Baza avtomatik yaradılır və diskə yazılır', async () => {
    assert.ok(fs.existsSync(file));
    const st = await call('app:status');
    assert.strictEqual(st.setup_done, false);
  });
  await test('Quraşdırmadan əvvəl qorunan əməliyyatlar bloklanır', async () => {
    await rejects(call('tables:list'), /Sessiya/);
  });
  await test('İlk açılışda admin yaradılır', async () => {
    const u = await call('auth:setup', { business_name: 'Test Klub', full_name: 'Admin Adminov', username: 'admin', password: '1234' });
    assert.strictEqual(u.role, 'admin');
    await rejects(call('auth:setup', { business_name: 'X', full_name: 'Y', username: 'z', password: '1234' }), /artıq/);
  });
  await test('Yanlış şifrə ilə giriş olmur', async () => {
    await call('auth:logout');
    await rejects(call('auth:login', { username: 'admin', password: 'yanlis' }), /yanlışdır/);
    await call('auth:login', { username: 'admin', password: '1234' });
  });

  console.log('\nKassa');
  await test('Kassa açılmadan satış olmur', async () => {
    await rejects(call('sales:checkout', { source: 'quick', items: [{ name: 'Test', unit_price: 100, qty: 1 }] }), /Kassa açılmayıb/);
  });
  await test('Kassa açılışı 50 AZN', async () => {
    const st = await call('cash:open', { opening_amount: 5000 });
    assert.strictEqual(st.summary.expected_cash, 5000);
  });

  console.log('\nPlayStation masaları');
  let ps5;
  await test('PS5-01 masası 5 AZN/saat', async () => {
    const list = await call('tables:list');
    ps5 = list.tables.find(t => t.name === 'PS5-01');
    assert.ok(ps5);
    assert.strictEqual(ps5.hourly_rate, 500);
    assert.strictEqual(ps5.status, 'free');
  });
  await test('2 saat 30 dəqiqə = 12.50 AZN (spesifikasiyadakı nümunə)', async () => {
    await call('tables:start', { id: ps5.id });
    advance(150 * MIN);
    const t = await call('tables:get', { id: ps5.id });
    assert.strictEqual(t.session.elapsed_ms, 150 * MIN);
    assert.strictEqual(t.session.time_amount, 1250);
  });
  await test('Fasilə vaxtı hesaba daxil edilmir', async () => {
    await call('tables:pause', { id: ps5.id });
    advance(20 * MIN);
    let t = await call('tables:get', { id: ps5.id });
    assert.strictEqual(t.status, 'paused');
    assert.strictEqual(t.session.time_amount, 1250);
    await call('tables:resume', { id: ps5.id });
    advance(30 * MIN);
    t = await call('tables:get', { id: ps5.id });
    assert.strictEqual(t.session.elapsed_ms, 180 * MIN);
    assert.strictEqual(t.session.time_amount, 1500);
  });
  await test('Saniyələr növbəti dəqiqəyə yuvarlaqlaşdırılır', async () => {
    advance(10 * 1000);
    const t = await call('tables:get', { id: ps5.id });
    assert.strictEqual(t.session.billed_minutes, 181);
    assert.strictEqual(t.session.time_amount, Math.round(181 * 500 / 60));
    advance(50 * 1000);
  });

  console.log('\nMenyu, sifariş və anbar');
  let cola, pult, cats;
  await test('Məhsul əlavə etmək (ilkin anbar qalığı ilə)', async () => {
    cats = await call('categories:list', {});
    const drinks = cats.find(c => c.name === 'İçkilər');
    cola = await call('products:save', { name: 'Coca-Cola 0.5', kind: 'menu', category_id: drinks.id, barcode: '5449000000996', cost_price: 60, sale_price: 150, min_stock: 5, initial_stock: 24 });
    assert.strictEqual(cola.stock, 24);
    const acc = cats.find(c => c.name === 'Pultlar');
    pult = await call('products:save', { name: 'PS5 DualSense pult', kind: 'accessory', category_id: acc.id, barcode: '711719399506', cost_price: 9000, sale_price: 13500, min_stock: 2, initial_stock: 3 });
    assert.strictEqual(pult.stock, 3);
    await rejects(call('products:save', { name: 'Dublikat', barcode: '5449000000996', sale_price: 100 }), /barkod/);
  });
  await test('Barkodla məhsul tapılır', async () => {
    const p = await call('products:barcode', { code: '5449000000996' });
    assert.strictEqual(p.id, cola.id);
  });
  let order;
  await test('Aktiv masaya sifariş əlavə olunur və anbar azalır', async () => {
    order = await call('orders:create', { table_id: ps5.id });
    order = await call('orders:addItem', { order_id: order.id, product_id: cola.id, qty: 2 });
    order = await call('orders:addItem', { order_id: order.id, product_id: cola.id, qty: 1 });
    assert.strictEqual(order.items.length, 1);
    assert.strictEqual(order.items[0].qty, 3);
    assert.strictEqual(order.total, 450);
    const p = await call('products:get', { id: cola.id });
    assert.strictEqual(p.stock, 21);
    const again = await call('orders:create', { table_id: ps5.id });
    assert.strictEqual(again.id, order.id, 'eyni sessiya üçün eyni sifariş');
  });
  await test('Say azaldılanda anbara qaytarılır', async () => {
    order = await call('orders:setQty', { item_id: order.items[0].id, qty: 2 });
    assert.strictEqual(order.total, 300);
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 22);
  });
  await test('Mətbəxə göndərmə yalnız yeni məhsulları göndərir', async () => {
    const r = await call('orders:markSent', { order_id: order.id });
    assert.strictEqual(r.lines[0].qty, 2);
    await rejects(call('orders:markSent', { order_id: order.id }), /yeni məhsul yoxdur/);
    order = await call('orders:addItem', { order_id: order.id, product_id: cola.id, qty: 1 });
    const r2 = await call('orders:markSent', { order_id: order.id });
    assert.strictEqual(r2.lines[0].qty, 1);
    order = await call('orders:setQty', { item_id: order.items[0].id, qty: 2 });
  });
  await test('Masa hesabında vaxt + sifariş birlikdə görünür', async () => {
    const t = await call('tables:get', { id: ps5.id });
    assert.strictEqual(t.session.orders_total, 300);
    assert.strictEqual(t.session.total, t.session.time_amount + 300);
  });
  await test('Anbarda olmayan qədər satmaq olmur', async () => {
    await rejects(call('orders:addItem', { order_id: order.id, product_id: pult.id, qty: 10 }), /kifayət qədər yoxdur/);
  });

  console.log('\nMasa dəyişdirmə');
  let ps4;
  await test('Sessiya başqa masaya köçürülür, sifarişlər də köçür, qiymət seqmentlərlə hesablanır', async () => {
    const list = await call('tables:list');
    ps4 = list.tables.find(t => t.name === 'PS4-01');
    const before = await call('tables:get', { id: ps5.id });
    const amountBefore = before.session.time_amount; // 181 dəq PS5-də
    await call('tables:move', { from_id: ps5.id, to_id: ps4.id });
    advance(60 * MIN);
    const t = await call('tables:get', { id: ps4.id });
    assert.strictEqual((await call('tables:get', { id: ps5.id })).status, 'free');
    assert.strictEqual(t.status, 'active');
    assert.strictEqual(t.session.orders_total, 300);
    assert.strictEqual(t.session.time_amount, Math.round((181 * 60000 * 500 / 3600 + 60 * 60000 * 400 / 3600) / 1000));
    assert.ok(t.session.time_amount >= amountBefore + 400);
  });

  console.log('\nHesabın bağlanması və kassa');
  let sale1;
  await test('Masa dayandırılır → "Hesab gözləyir"', async () => {
    const t = await call('tables:stop', { id: ps4.id });
    assert.strictEqual(t.status, 'awaiting');
    advance(5 * MIN);
    const t2 = await call('tables:get', { id: ps4.id });
    assert.strictEqual(t2.session.time_amount, t.session.time_amount, 'dayandıqdan sonra məbləğ artmır');
  });
  await test('Hesab nağd bağlanır, qəbz nömrəsi yaranır, kassaya əlavə olunur', async () => {
    const bill = await call('tables:bill', { id: ps4.id });
    const total = bill.subtotal;
    sale1 = await call('sales:checkout', { source: 'table', table_id: ps4.id, payment: { method: 'cash', received: total + 1000 } });
    assert.match(sale1.receipt_no, /^261207-0001$/);
    assert.strictEqual(sale1.total, total);
    assert.strictEqual(sale1.change_amount, 1000);
    assert.strictEqual(sale1.items.filter(i => i.kind === 'ps').length, 1);
    assert.strictEqual(sale1.items.filter(i => i.kind === 'menu').length, 1);
    const st = await call('cash:status');
    assert.strictEqual(st.summary.expected_cash, 5000 + total);
    const t = await call('tables:get', { id: ps4.id });
    assert.strictEqual(t.status, 'free');
    assert.strictEqual(t.session, null);
    const o = await call('orders:get', { id: order.id });
    assert.strictEqual(o.status, 'paid');
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 22, 'stok ikinci dəfə çıxılmır');
  });
  await test('Minimum ödəniş müddəti tətbiq olunur', async () => {
    const t = await call('tables:save', { name: 'PS5-02', console_type: 'PS5', hourly_rate: 600, min_minutes: 30 });
    await call('tables:start', { id: t.id });
    advance(10 * MIN);
    const g = await call('tables:get', { id: t.id });
    assert.strictEqual(g.session.billed_minutes, 30);
    assert.strictEqual(g.session.time_amount, 300);
    const s = await call('sales:checkout', { source: 'table', table_id: t.id, payment: { method: 'card' } });
    assert.strictEqual(s.total, 300);
    assert.strictEqual(s.card_amount, 300);
  });
  await test('Sürətli satış (aksesuar) – qarışıq ödəniş, anbar azalır', async () => {
    const s = await call('sales:checkout', { source: 'quick', items: [{ product_id: pult.id, qty: 1 }, { product_id: cola.id, qty: 2 }], payment: { method: 'mixed', card: 10000, received: 4000 } });
    assert.strictEqual(s.total, 13800);
    assert.strictEqual(s.card_amount, 10000);
    assert.strictEqual(s.cash_amount, 3800);
    assert.strictEqual(s.change_amount, 200);
    assert.strictEqual((await call('products:get', { id: pult.id })).stock, 2);
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 20);
    assert.strictEqual(s.cost_total, 9000 + 120);
  });
  await test('Kifayət etməyən nağd ödəniş rədd edilir', async () => {
    await rejects(call('sales:checkout', { source: 'quick', items: [{ product_id: cola.id, qty: 1 }], payment: { method: 'cash', received: 100 } }), /kifayət deyil/);
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 20, 'uğursuz satışda stok dəyişmir (rollback)');
  });
  await test('Gözləmədə saxlanan ayrıca sifariş və onun ödənişi', async () => {
    const o = await call('orders:fromCart', { items: [{ product_id: cola.id, qty: 1 }], customer: 'Əli', status: 'held' });
    assert.strictEqual(o.status, 'held');
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 19);
    const s = await call('sales:checkout', { source: 'order', order_id: o.id, payment: { method: 'cash' } });
    assert.strictEqual(s.total, 150);
    assert.strictEqual(s.customer, 'Əli');
  });
  await test('Sifariş ləğv edildikdə məhsul anbara qayıdır', async () => {
    const o = await call('orders:fromCart', { items: [{ product_id: cola.id, qty: 3 }] });
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 16);
    await call('orders:cancel', { order_id: o.id, reason: 'Müştəri imtina etdi' });
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 19);
  });
  await test('Endirim', async () => {
    const s = await call('sales:checkout', { source: 'quick', items: [{ product_id: cola.id, qty: 2 }], discount: 50, payment: { method: 'cash' } });
    assert.strictEqual(s.subtotal, 300);
    assert.strictEqual(s.total, 250);
  });

  console.log('\nÇap xidməti');
  await test('Çap sifarişi: 10 səhifə × 2 nüsxə A4 rəngli = 10.00 AZN', async () => {
    const svcs = await call('print:services');
    const color = svcs.find(s => s.name === 'A4 rəngli çap');
    const j = await call('print:createJob', { service_id: color.id, file_name: 'referat.pdf', pages: 10, copies: 2, customer: 'Tələbə' });
    assert.strictEqual(j.total, 1000);
    assert.strictEqual(j.payment_status, 'unpaid');
    const s = await call('sales:checkout', { source: 'print', print_job_ids: [j.id], payment: { method: 'cash' } });
    assert.strictEqual(s.total, 1000);
    const jobs = await call('print:jobs', {});
    assert.strictEqual(jobs[0].payment_status, 'paid');
    await rejects(call('sales:checkout', { source: 'print', print_job_ids: [j.id], payment: { method: 'cash' } }), /artıq ödənilib/);
  });

  console.log('\nAnbar');
  await test('Mal mədaxili orta maya dəyərini yeniləyir və kassadan ödənə bilər', async () => {
    const cashBefore = (await call('cash:status')).summary.expected_cash;
    const p = await call('stock:in', { product_id: cola.id, qty: 17, unit_cost: 80, pay_from_cash: true });
    assert.strictEqual(p.stock, 34);
    assert.strictEqual(p.cost_price, Math.round((17 * 60 + 17 * 80) / 34));
    const cashAfter = (await call('cash:status')).summary.expected_cash;
    assert.strictEqual(cashBefore - cashAfter, 17 * 80);
  });
  await test('Məxaric və inventarizasiya', async () => {
    let p = await call('stock:out', { product_id: cola.id, qty: 4, note: 'Xarab olub' });
    assert.strictEqual(p.stock, 30);
    p = await call('stock:adjust', { product_id: cola.id, actual: 28 });
    assert.strictEqual(p.stock, 28);
    const mv = await call('stock:movements', { product_id: cola.id });
    assert.ok(mv.some(m => m.type === 'adjust' && m.qty === -2));
  });
  await test('Minimum stok xəbərdarlığı', async () => {
    await call('sales:checkout', { source: 'quick', items: [{ product_id: pult.id, qty: 1 }], payment: { method: 'card' } });
    const low = await call('products:list', { low: true });
    assert.ok(low.some(p => p.id === pult.id));
    const sum = await call('stock:summary');
    assert.ok(sum.low_count >= 1);
    assert.ok(sum.stock_cost_value > 0);
  });

  console.log('\nSatışın ləğvi');
  await test('Ləğv edilmiş satış stoku və kassanı geri qaytarır', async () => {
    const before = (await call('cash:status')).summary.expected_cash;
    const s = await call('sales:checkout', { source: 'quick', items: [{ product_id: cola.id, qty: 4 }], payment: { method: 'cash' } });
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 24);
    await call('sales:void', { sale_id: s.id, reason: 'Səhv vurulub' });
    assert.strictEqual((await call('products:get', { id: cola.id })).stock, 28);
    assert.strictEqual((await call('cash:status')).summary.expected_cash, before);
    await rejects(call('sales:void', { sale_id: s.id, reason: 'x' }), /artıq/);
  });

  console.log('\nXərclər və hesabatlar');
  await test('Xərc qeydiyyatı kassadan çıxılır', async () => {
    const before = (await call('cash:status')).summary.expected_cash;
    await call('cash:expense', { amount: 2000, category: 'İnternet', note: 'Dekabr' });
    assert.strictEqual(before - (await call('cash:status')).summary.expected_cash, 2000);
    await rejects(call('cash:expense', { amount: 99999999, category: 'Digər' }), /kifayət qədər nağd/);
  });
  await test('Günlük hesabat: gəlirlər növlər üzrə, xalis mənfəət', async () => {
    const from = new Date(2026, 11, 7).getTime();
    const to = new Date(2026, 11, 8).getTime();
    const r = await call('reports:get', { from, to });
    const f = r.summary;
    const sum = f.by_kind.ps + f.by_kind.menu + f.by_kind.accessory + f.by_kind.print + f.by_kind.other;
    assert.strictEqual(sum - f.discount, f.total_sales);
    assert.strictEqual(f.by_kind.print, 1000);
    assert.strictEqual(f.expenses, 2000);
    assert.strictEqual(f.purchases, 24 * 60 + 3 * 9000 + 17 * 80, 'ilkin qalıq + mədaxil');
    assert.strictEqual(f.net_profit, f.total_sales - f.cost_of_goods - f.expenses);
    assert.strictEqual(f.void_count, 1);
    assert.ok(r.top_products.length > 0);
    assert.ok(r.table_stats.find(t => t.name === 'PS4-01').revenue > 0);
    assert.strictEqual(r.days.length, 1);
  });
  await test('İdarə paneli göstəriciləri', async () => {
    const d = await call('dashboard');
    assert.ok(d.today.total_sales > 0);
    assert.strictEqual(d.shift_open, true);
    assert.ok(d.cash_balance > 0);
    assert.strictEqual(d.tables.free, d.tables.total);
  });
  await test('Kassa bağlanışı: fərq hesablanır', async () => {
    const st = await call('cash:status');
    const r = await call('cash:close', { counted_amount: st.summary.expected_cash - 100 });
    assert.strictEqual(r.shift.status, 'closed');
    assert.strictEqual(r.shift.difference, -100);
    assert.strictEqual((await call('cash:status')).shift, null);
  });

  console.log('\nİstifadəçilər və səlahiyyətlər');
  await test('Kassir yalnız icazə verilmiş əməliyyatları edə bilir', async () => {
    await call('users:save', { full_name: 'Kassir Kassirov', username: 'kassir', role: 'cashier', password: '1111', permissions: ['tables.operate', 'orders', 'sales', 'cash', 'print'] });
    await call('auth:logout');
    await call('auth:login', { username: 'kassir', password: '1111' });
    await rejects(call('tables:save', { name: 'X', console_type: 'PS4', hourly_rate: 100 }), /səlahiyyət/);
    await rejects(call('products:save', { name: 'X', sale_price: 100 }), /səlahiyyət/);
    await rejects(call('reports:get', { from: 0, to: 1 }), /səlahiyyət/);
    await rejects(call('users:list'), /səlahiyyət/);
    await rejects(call('settings:save', { business_name: 'X' }), /səlahiyyət/);
    await call('cash:open', { opening_amount: 0 });
    await rejects(call('sales:checkout', { source: 'quick', items: [{ product_id: cola.id, qty: 1 }], discount: 10, payment: { method: 'cash' } }), /Endirim/);
    const s = await call('sales:checkout', { source: 'quick', items: [{ product_id: cola.id, qty: 1 }], payment: { method: 'cash' } });
    await rejects(call('sales:void', { sale_id: s.id, reason: 'x' }), /səlahiyyət/);
    const t = (await call('tables:list')).tables[0];
    await call('tables:start', { id: t.id });
    await rejects(call('tables:cancel', { table_id: t.id }), /səlahiyyət/);
    await call('auth:logout');
    await call('auth:login', { username: 'admin', password: '1234' });
    await call('tables:cancel', { table_id: t.id, reason: 'test' });
  });
  await test('Son admini deaktiv etmək olmur', async () => {
    const users = await call('users:list');
    const admin = users.find(u => u.username === 'admin');
    await rejects(call('users:save', { ...admin, role: 'cashier' }), /admin/);
  });
  await test('Əməliyyat tarixçəsi qeyd olunur', async () => {
    const log = await call('audit:list', {});
    assert.ok(log.length > 20);
    assert.ok(log.some(l => l.action === 'Satış ləğv edildi'));
    assert.ok(log.some(l => l.action === 'Uğursuz giriş'));
  });

  console.log('\nVerilənlərin saxlanması, backup və restore');
  await test('Proqram yenidən açıldıqda bütün məlumatlar qalır', async () => {
    const salesBefore = db.value('SELECT COUNT(*) FROM sales');
    db.close();
    db = await Database.open(file);
    migrate(db);
    seed(db);
    api = createApi(db, {}, { clock });
    await api.call('auth:login', { username: 'admin', password: '1234' });
    assert.strictEqual(db.value('SELECT COUNT(*) FROM sales'), salesBefore);
    assert.strictEqual(db.value("SELECT COUNT(*) FROM categories WHERE name='İçkilər'"), 1, 'seed təkrarlanmır');
  });
  await test('Backup faylı yaradılır, dəyişiklikdən sonra restore köhnə vəziyyəti qaytarır', async () => {
    const backup = require('../src/main/backup');
    const bdir = path.join(dir, 'backups');
    const bfile = backup.createBackup(db, bdir, 'manual');
    assert.ok(fs.existsSync(bfile));
    await Database.validate(fs.readFileSync(bfile), REQUIRED_TABLES);
    const count = db.value('SELECT COUNT(*) FROM products');
    await api.call('products:save', { name: 'Backupdan sonra', sale_price: 100 });
    assert.strictEqual(db.value('SELECT COUNT(*) FROM products'), count + 1);
    db.close();
    await backup.restoreFile(bfile, file, bdir);
    db = await Database.open(file);
    assert.strictEqual(db.value('SELECT COUNT(*) FROM products'), count);
    assert.ok(backup.listBackups(bdir).some(b => b.name.includes('pre-restore')), 'restore-dan əvvəl cari baza saxlanılır');
  });
  await test('Zədəli/yad fayl restore edilmir', async () => {
    const backup = require('../src/main/backup');
    const bad = path.join(dir, 'bad.db');
    fs.writeFileSync(bad, 'salam dünya');
    await rejects(backup.restoreFile(bad, file, path.join(dir, 'backups')), /SQLite/);
  });
  await test('Köhnə avtomatik backup-lar təmizlənir', async () => {
    const backup = require('../src/main/backup');
    const bdir = path.join(dir, 'auto');
    for (let i = 0; i < 6; i++) backup.createBackup(db, bdir, 'auto', 4);
    assert.strictEqual(backup.listBackups(bdir).filter(b => b.name.includes('auto')).length, 4);
  });

  console.log('\nQəbz');
  await test('Qəbz HTML-i bütün tələb olunan sahələri ehtiva edir', async () => {
    const receipt = require('../src/shared/receipt');
    const sale = (await createApi(db, {}, { clock }).call('app:status')) && db.get('SELECT * FROM sales WHERE id = ?', [sale1.id]);
    sale.items = db.all('SELECT * FROM sale_items WHERE sale_id = ?', [sale1.id]);
    for (const w of ['58', '80', 'A4']) {
      const html = receipt.saleReceipt(sale, { business_name: 'Test Klub', business_address: 'Bakı', receipt_footer: 'Sağ olun', receipt_width: w });
      for (const s of ['Test Klub', sale.receipt_no, 'Nağd', 'CƏMİ', sale.items[0].name, (sale.total / 100).toFixed(2)]) {
        assert.ok(html.includes(s), w + ' qəbzdə yoxdur: ' + s);
      }
    }
  });

  db.close();
  const failed = results.filter(r => !r[0]);
  console.log(`\n${results.length - failed.length}/${results.length} test uğurlu`);
  fs.rmSync(dir, { recursive: true, force: true });
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
