'use strict';
/** Baza ilk dəfə yaradıldıqda başlanğıc məlumatlar */
const { getSetting, setSetting } = require('./core');

function seed(db) {
  if (getSetting(db, 'seeded', false)) return;
  db.tx(() => {
    const menuCats = ['İçkilər', 'Qəhvə', 'Çay', 'Fast food', 'Şirniyyat', 'Digər'];
    menuCats.forEach((n, i) => db.run('INSERT INTO categories (name, kind, sort, active) VALUES (?,?,?,1)', [n, 'menu', i]));
    const accCats = ['Pultlar', 'Kabellər', 'Qulaqlıqlar', 'Adapterlər', 'Oyun diskləri', 'Digər aksesuarlar'];
    accCats.forEach((n, i) => db.run('INSERT INTO categories (name, kind, sort, active) VALUES (?,?,?,1)', [n, 'accessory', i]));

    const services = [
      ['A4 ağ-qara çap', 'print', 0, 'A4', 20, 'səhifə'],
      ['A4 rəngli çap', 'print', 1, 'A4', 50, 'səhifə'],
      ['Sənəd çapı', 'print', 0, 'A4', 20, 'səhifə'],
      ['Şəkil çapı (A4)', 'photo', 1, 'A4', 150, 'ədəd'],
      ['Foto çapı 10x15', 'photo', 1, '10x15', 50, 'ədəd'],
      ['Skan xidməti', 'scan', 0, 'A4', 30, 'səhifə'],
      ['Surət (kseroks) ağ-qara', 'copy', 0, 'A4', 15, 'səhifə'],
      ['Digər xidmət', 'other', 0, 'A4', 100, 'ədəd']
    ];
    services.forEach((s, i) => db.run('INSERT INTO print_services (name, type, color, paper_size, price, unit, sort, active) VALUES (?,?,?,?,?,?,?,1)', [...s, i]));

    const ts = Date.now();
    [['PS3-01', 'PS3', 300], ['PS4-01', 'PS4', 400], ['PS5-01', 'PS5', 500]].forEach((t, i) =>
      db.run("INSERT INTO console_tables (name, console_type, hourly_rate, min_minutes, sort, status, active, created_at) VALUES (?,?,?,0,?,'free',1,?)", [...t, i, ts]));
    setSetting(db, 'seeded', true);
  });
}

module.exports = { seed };
