'use strict';
const { getSetting, setSetting, audit, str, int } = require('./core');

const DEFAULTS = {
  business_name: 'İşPOS',
  business_address: '',
  business_phone: '',
  business_tax_id: '',
  receipt_footer: 'Bizi seçdiyiniz üçün təşəkkür edirik!',
  receipt_printer: '',
  receipt_width: '80',
  receipt_auto_print: true,
  receipt_copies: 1,
  kitchen_printer: '',
  kitchen_width: '80',
  kitchen_auto_print: true,
  a4_printer: '',
  print_service_printer: '',
  theme: 'dark',
  billing_round_minutes: 1,
  default_min_minutes: 0,
  allow_negative_stock: false,
  backup_auto: true,
  backup_interval_hours: 4,
  backup_keep: 30,
  backup_extra_dir: '',
  table_alarm_minutes: 0
};

const TYPES = {
  receipt_auto_print: 'bool', kitchen_auto_print: 'bool', allow_negative_stock: 'bool', backup_auto: 'bool',
  receipt_copies: 'int', billing_round_minutes: 'int', default_min_minutes: 'int', backup_interval_hours: 'int', backup_keep: 'int',
  table_alarm_minutes: 'int'
};

function getAll(ctx) {
  const out = {};
  for (const k of Object.keys(DEFAULTS)) out[k] = getSetting(ctx.db, k, DEFAULTS[k]);
  return out;
}

function get(ctx, key) { return getSetting(ctx.db, key, DEFAULTS[key]); }

function save(ctx, values) {
  const changed = [];
  ctx.db.tx(() => {
    for (const [k, v] of Object.entries(values || {})) {
      if (!(k in DEFAULTS)) continue;
      let val = v;
      if (TYPES[k] === 'bool') val = !!v;
      else if (TYPES[k] === 'int') val = int(v, k, { min: 0 });
      else val = str(v, k, { max: 500 });
      if (k === 'business_name' && !val) val = DEFAULTS.business_name;
      if (k === 'receipt_width' && !['58', '80', 'A4'].includes(val)) val = '80';
      if (k === 'kitchen_width' && !['58', '80', 'A4'].includes(val)) val = '80';
      if (k === 'theme' && !['dark', 'light'].includes(val)) val = 'dark';
      if (k === 'billing_round_minutes' && val < 1) val = 1;
      if (k === 'receipt_copies' && val < 1) val = 1;
      if (k === 'backup_keep' && val < 3) val = 3;
      if (k === 'backup_interval_hours' && val < 1) val = 1;
      const old = getSetting(ctx.db, k, DEFAULTS[k]);
      if (JSON.stringify(old) !== JSON.stringify(val)) {
        setSetting(ctx.db, k, val);
        changed.push(k);
      }
    }
    if (changed.length) audit(ctx, 'Parametrlər dəyişdirildi', changed.join(', '));
  });
  return getAll(ctx);
}

/** Yalnız tema kimi şəxsi/vizual parametrlər – hər istifadəçi dəyişə bilər */
function setTheme(ctx, theme) {
  setSetting(ctx.db, 'theme', theme === 'light' ? 'light' : 'dark');
  return get(ctx, 'theme');
}

module.exports = { DEFAULTS, getAll, get, save, setTheme };
