'use strict';
/** Çap xidmətləri (qiymətlər) və çap sifarişləri tarixçəsi */
const { fail, now, int, str, audit } = require('./core');

const TYPES = { print: 'Çap', photo: 'Foto/şəkil çapı', scan: 'Skan', copy: 'Surət (kseroks)', other: 'Digər' };
const PAPER_SIZES = ['A4', 'A3', 'A5', 'Letter', '10x15', '13x18', '15x21'];

function listServices(ctx, { all } = {}) {
  return ctx.db.all(`SELECT * FROM print_services ${all ? '' : 'WHERE active = 1'} ORDER BY sort, id`);
}

function saveService(ctx, data) {
  const { db } = ctx;
  const name = str(data.name, 'Xidmətin adı', { required: true, max: 80 });
  const type = TYPES[data.type] ? data.type : 'print';
  const color = data.color ? 1 : 0;
  const paper_size = PAPER_SIZES.includes(data.paper_size) ? data.paper_size : 'A4';
  const price = int(data.price, 'Qiymət', { min: 0 });
  const unit = str(data.unit || 'səhifə', 'Vahid', { max: 20 }) || 'səhifə';
  const sort = int(data.sort || 0, 'Sıra', { min: 0 });
  return db.tx(() => {
    if (data.id) {
      const old = db.get('SELECT * FROM print_services WHERE id=?', [data.id]);
      if (!old) fail('Xidmət tapılmadı');
      db.run('UPDATE print_services SET name=?, type=?, color=?, paper_size=?, price=?, unit=?, sort=?, active=? WHERE id=?',
        [name, type, color, paper_size, price, unit, sort, data.active === false ? 0 : 1, data.id]);
      audit(ctx, 'Çap xidməti redaktəsi', `${name}: ${(old.price / 100).toFixed(2)} → ${(price / 100).toFixed(2)} AZN/${unit}`);
      return db.get('SELECT * FROM print_services WHERE id=?', [data.id]);
    }
    const r = db.run('INSERT INTO print_services (name, type, color, paper_size, price, unit, sort, active) VALUES (?,?,?,?,?,?,?,1)',
      [name, type, color, paper_size, price, unit, sort]);
    audit(ctx, 'Yeni çap xidməti', `${name}: ${(price / 100).toFixed(2)} AZN/${unit}`);
    return db.get('SELECT * FROM print_services WHERE id=?', [r.lastId]);
  });
}

function removeService(ctx, id) {
  const s = ctx.db.get('SELECT * FROM print_services WHERE id=?', [id]);
  if (!s) fail('Xidmət tapılmadı');
  ctx.db.run('UPDATE print_services SET active=0 WHERE id=?', [id]);
  audit(ctx, 'Çap xidməti silindi', s.name);
  return true;
}

function createJob(ctx, data) {
  const { db } = ctx;
  return db.tx(() => {
    const svc = db.get('SELECT * FROM print_services WHERE id = ? AND active = 1', [int(data.service_id, 'Xidmət')]);
    if (!svc) fail('Xidmət seçilməyib');
    const pages = int(data.pages || 1, 'Səhifə sayı', { min: 1, max: 100000 });
    const copies = int(data.copies || 1, 'Nüsxə sayı', { min: 1, max: 10000 });
    const color = data.color === undefined ? svc.color : (data.color ? 1 : 0);
    const paper_size = PAPER_SIZES.includes(data.paper_size) ? data.paper_size : svc.paper_size;
    const total = svc.price * pages * copies;
    const r = db.run(`INSERT INTO print_jobs (customer, file_name, service_id, service_name, service_type, pages, copies, color, paper_size,
      unit_price, total, payment_status, printed, printer, user_id, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,'unpaid',0,?,?,?,?)`,
    [str(data.customer, 'Müştəri', { max: 100 }) || null, str(data.file_name, 'Fayl adı', { max: 255 }) || null, svc.id, svc.name, svc.type,
      pages, copies, color, paper_size, svc.price, total, str(data.printer, 'Printer', { max: 200 }) || null, ctx.user && ctx.user.id,
      str(data.note, 'Qeyd', { max: 300 }) || null, now(ctx)]);
    audit(ctx, 'Çap sifarişi', `${svc.name}: ${pages} səh × ${copies} nüsxə = ${(total / 100).toFixed(2)} AZN`);
    return getJob(ctx, r.lastId);
  });
}

function getJob(ctx, id) {
  const j = ctx.db.get('SELECT j.*, u.full_name AS user_name, s.receipt_no FROM print_jobs j LEFT JOIN users u ON u.id=j.user_id LEFT JOIN sales s ON s.id=j.sale_id WHERE j.id = ?', [id]);
  if (!j) fail('Çap sifarişi tapılmadı');
  return j;
}

function markPrinted(ctx, { id, printer }) {
  ctx.db.run('UPDATE print_jobs SET printed = printed + 1, printer = COALESCE(?, printer) WHERE id = ?', [printer || null, id]);
  return getJob(ctx, id);
}

function cancelJob(ctx, { id }) {
  return ctx.db.tx(() => {
    const j = getJob(ctx, id);
    if (j.payment_status !== 'unpaid') fail('Ödənilmiş sifarişi buradan ləğv etmək olmaz. Satışı ləğv edin');
    ctx.db.run("UPDATE print_jobs SET payment_status='cancelled' WHERE id=?", [id]);
    audit(ctx, 'Çap sifarişi ləğv edildi', `#${id} ${j.service_name}`);
    return getJob(ctx, id);
  });
}

function listJobs(ctx, { from, to, status, search, limit } = {}) {
  let sql = 'SELECT j.*, u.full_name AS user_name, s.receipt_no FROM print_jobs j LEFT JOIN users u ON u.id=j.user_id LEFT JOIN sales s ON s.id=j.sale_id WHERE 1=1';
  const p = [];
  if (from) { sql += ' AND j.created_at >= ?'; p.push(from); }
  if (to) { sql += ' AND j.created_at < ?'; p.push(to); }
  if (status) { sql += ' AND j.payment_status = ?'; p.push(status); }
  if (search) { sql += ' AND (j.customer LIKE ? OR j.file_name LIKE ?)'; p.push('%' + search + '%', '%' + search + '%'); }
  return ctx.db.all(sql + ' ORDER BY j.id DESC LIMIT ' + Math.min(5000, Number(limit) || 500), p);
}

module.exports = { TYPES, PAPER_SIZES, listServices, saveService, removeService, createJob, getJob, markPrinted, cancelJob, listJobs };
