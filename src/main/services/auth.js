'use strict';
const crypto = require('crypto');
const { fail, now, str, audit, getSetting, setSetting } = require('./core');
const { PERMISSIONS, ROLE_PRESETS } = require('../../shared/permissions');

function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, hash, salt) {
  const h = crypto.scryptSync(String(password), salt, 64);
  const b = Buffer.from(hash, 'hex');
  return b.length === h.length && crypto.timingSafeEqual(b, h);
}

function publicUser(u) {
  if (!u) return null;
  let perms = [];
  try { perms = JSON.parse(u.permissions || '[]'); } catch (_) { perms = []; }
  if (u.role === 'admin') perms = Object.keys(PERMISSIONS);
  return {
    id: u.id, username: u.username, full_name: u.full_name, role: u.role,
    permissions: perms, active: !!u.active, last_login: u.last_login, created_at: u.created_at
  };
}

function cleanPerms(list) {
  const valid = Object.keys(PERMISSIONS);
  return Array.from(new Set((Array.isArray(list) ? list : []).filter(p => valid.includes(p))));
}

function validatePassword(p) {
  if (!p || String(p).length < 4) fail('Şifrə ən azı 4 simvol olmalıdır');
}

function isSetupDone(db) {
  return db.value("SELECT COUNT(*) FROM users WHERE role = 'admin' AND active = 1") > 0;
}

/** İlk açılışda admin hesabı və müəssisə məlumatları */
function setup(ctx, { business_name, full_name, username, password }) {
  const { db } = ctx;
  if (isSetupDone(db)) fail('Proqram artıq quraşdırılıb');
  business_name = str(business_name, 'Müəssisənin adı', { required: true, max: 100 });
  full_name = str(full_name, 'Ad, soyad', { required: true, max: 100 });
  username = str(username, 'İstifadəçi adı', { required: true, max: 40 });
  validatePassword(password);
  return db.tx(() => {
    setSetting(db, 'business_name', business_name);
    const { hash, salt } = hashPassword(password);
    const r = db.run(
      'INSERT INTO users (username, full_name, role, password_hash, salt, permissions, active, created_at) VALUES (?,?,?,?,?,?,1,?)',
      [username, full_name, 'admin', hash, salt, JSON.stringify(ROLE_PRESETS.admin), now(ctx)]
    );
    const user = publicUser(db.get('SELECT * FROM users WHERE id = ?', [r.lastId]));
    audit({ ...ctx, user }, 'Quraşdırma', 'Admin hesabı yaradıldı: ' + username);
    return user;
  });
}

function login(ctx, { username, password }) {
  const { db } = ctx;
  const u = db.get('SELECT * FROM users WHERE username = ?', [str(username, 'İstifadəçi adı', { required: true })]);
  if (!u || !verifyPassword(password || '', u.password_hash, u.salt)) {
    audit(ctx, 'Uğursuz giriş', 'İstifadəçi: ' + username);
    fail('İstifadəçi adı və ya şifrə yanlışdır');
  }
  if (!u.active) fail('Bu istifadəçi deaktiv edilib');
  db.run('UPDATE users SET last_login = ? WHERE id = ?', [now(ctx), u.id]);
  const user = publicUser(u);
  audit({ ...ctx, user }, 'Giriş', 'Sistemə daxil oldu');
  return user;
}

function loginNames(ctx) {
  return ctx.db.all('SELECT username, full_name, role FROM users WHERE active = 1 ORDER BY role, full_name');
}

function listUsers(ctx) {
  return ctx.db.all('SELECT * FROM users ORDER BY active DESC, role, full_name').map(publicUser);
}

function saveUser(ctx, data) {
  const { db } = ctx;
  const full_name = str(data.full_name, 'Ad, soyad', { required: true, max: 100 });
  const username = str(data.username, 'İstifadəçi adı', { required: true, max: 40 });
  if (!/^[\p{L}\p{N}._-]+$/u.test(username)) fail('İstifadəçi adında boşluq və xüsusi simvollar ola bilməz');
  const role = ['admin', 'cashier', 'waiter'].includes(data.role) ? data.role : 'cashier';
  const perms = role === 'admin' ? ROLE_PRESETS.admin : cleanPerms(data.permissions);
  const active = data.active === undefined ? 1 : (data.active ? 1 : 0);
  return db.tx(() => {
    const dup = db.get('SELECT id FROM users WHERE username = ? AND id != ?', [username, data.id || 0]);
    if (dup) fail('Bu istifadəçi adı artıq mövcuddur');
    if (data.id) {
      const old = db.get('SELECT * FROM users WHERE id = ?', [data.id]);
      if (!old) fail('İstifadəçi tapılmadı');
      if (old.role === 'admin' && (role !== 'admin' || !active)) {
        const admins = db.value("SELECT COUNT(*) FROM users WHERE role='admin' AND active=1 AND id != ?", [data.id]);
        if (admins === 0) fail('Sistemdə ən azı bir aktiv admin qalmalıdır');
      }
      if (ctx.user && ctx.user.id === data.id && !active) fail('Öz hesabınızı deaktiv edə bilməzsiniz');
      db.run('UPDATE users SET username=?, full_name=?, role=?, permissions=?, active=? WHERE id=?',
        [username, full_name, role, JSON.stringify(perms), active, data.id]);
      if (data.password) {
        validatePassword(data.password);
        const { hash, salt } = hashPassword(data.password);
        db.run('UPDATE users SET password_hash=?, salt=? WHERE id=?', [hash, salt, data.id]);
      }
      audit(ctx, 'İstifadəçi redaktəsi', `${username} (${role})${data.password ? ', şifrə dəyişdirildi' : ''}`);
      return publicUser(db.get('SELECT * FROM users WHERE id = ?', [data.id]));
    }
    validatePassword(data.password);
    const { hash, salt } = hashPassword(data.password);
    const r = db.run('INSERT INTO users (username, full_name, role, password_hash, salt, permissions, active, created_at) VALUES (?,?,?,?,?,?,?,?)',
      [username, full_name, role, hash, salt, JSON.stringify(perms), active, now(ctx)]);
    audit(ctx, 'Yeni istifadəçi', `${username} (${role})`);
    return publicUser(db.get('SELECT * FROM users WHERE id = ?', [r.lastId]));
  });
}

function changeOwnPassword(ctx, { old_password, new_password }) {
  const u = ctx.db.get('SELECT * FROM users WHERE id = ?', [ctx.user.id]);
  if (!u || !verifyPassword(old_password || '', u.password_hash, u.salt)) fail('Köhnə şifrə yanlışdır');
  validatePassword(new_password);
  const { hash, salt } = hashPassword(new_password);
  ctx.db.run('UPDATE users SET password_hash=?, salt=? WHERE id=?', [hash, salt, u.id]);
  audit(ctx, 'Şifrə dəyişdirildi', 'Öz şifrəsini dəyişdi');
  return true;
}

/** Endirim, ləğv kimi həssas əməliyyatlar üçün admin şifrəsi ilə təsdiq */
function verifyAdmin(ctx, { username, password }) {
  const u = ctx.db.get("SELECT * FROM users WHERE username = ? AND active = 1", [username || '']);
  if (!u || !verifyPassword(password || '', u.password_hash, u.salt)) fail('Şifrə yanlışdır');
  return publicUser(u);
}

module.exports = {
  hashPassword, verifyPassword, publicUser, isSetupDone, setup, login, loginNames,
  listUsers, saveUser, changeOwnPassword, verifyAdmin, getSetting
};
