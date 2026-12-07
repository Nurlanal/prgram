'use strict';
/** Səlahiyyətlər siyahısı. Admin bütün səlahiyyətlərə malikdir. */
const PERMISSIONS = {
  'tables.operate': 'PlayStation masalarını idarə etmək (başlat, dayandır, fasilə)',
  'tables.manage': 'Masa əlavə etmək, silmək və saatlıq qiyməti dəyişmək',
  'orders': 'Menyu sifarişləri qəbul etmək',
  'orders.cancel': 'Sifarişi və ya sifariş məhsulunu ləğv etmək',
  'sales': 'Satış etmək və hesab bağlamaq',
  'sales.discount': 'Endirim etmək',
  'sales.void': 'Tamamlanmış satışı ləğv etmək (geri qaytarma)',
  'print': 'Çap xidməti',
  'stock.view': 'Anbara baxmaq',
  'stock.manage': 'Məhsul əlavə/redaktə, anbara mal daxil/çıxış',
  'cash': 'Kassa açılışı/bağlanışı, pul əlavə etmək/çıxarmaq',
  'expenses': 'Xərc qeydiyyatı',
  'reports': 'Hesabatlara baxmaq və ixrac',
  'users': 'İstifadəçiləri idarə etmək',
  'settings': 'Sistem parametrləri, kateqoriyalar və qiymətlər',
  'backup': 'Ehtiyat nüsxə və bərpa',
  'audit': 'Əməliyyat tarixçəsinə baxmaq'
};

const ROLE_PRESETS = {
  admin: Object.keys(PERMISSIONS),
  cashier: ['tables.operate', 'orders', 'sales', 'print', 'stock.view', 'cash', 'expenses'],
  waiter: ['tables.operate', 'orders', 'stock.view']
};

const ROLE_NAMES = { admin: 'Administrator', cashier: 'Kassir', waiter: 'Ofisiant / İşçi' };

function hasPerm(user, perm) {
  if (!user) return false;
  if (!perm) return true;
  if (user.role === 'admin') return true;
  const list = Array.isArray(user.permissions) ? user.permissions : [];
  return list.includes(perm);
}

module.exports = { PERMISSIONS, ROLE_PRESETS, ROLE_NAMES, hasPerm };
