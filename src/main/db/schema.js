'use strict';
/**
 * Verilənlər bazası sxemi və miqrasiyalar.
 * Bütün pul məbləğləri QƏPİK ilə (tam ədəd) saxlanılır: 12.50 AZN = 1250.
 * Bütün vaxtlar epoch millisaniyə ilə saxlanılır.
 */

const MIGRATIONS = [
  // v1 – ilkin sxem
  `
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'cashier',
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    permissions TEXT NOT NULL DEFAULT '[]',
    active INTEGER NOT NULL DEFAULT 1,
    last_login INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    username TEXT,
    action TEXT NOT NULL,
    details TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_audit_time ON audit_log(created_at);

  CREATE TABLE console_tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    console_type TEXT NOT NULL,
    hourly_rate INTEGER NOT NULL,
    min_minutes INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'free',
    active INTEGER NOT NULL DEFAULT 1,
    sort INTEGER NOT NULL DEFAULT 0,
    note TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE table_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_id INTEGER NOT NULL REFERENCES console_tables(id),
    status TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    segment_start INTEGER NOT NULL,
    paused_ms INTEGER NOT NULL DEFAULT 0,
    pause_started INTEGER,
    accrued_ms INTEGER NOT NULL DEFAULT 0,
    accrued_amount INTEGER NOT NULL DEFAULT 0,
    rate INTEGER NOT NULL,
    min_minutes INTEGER NOT NULL DEFAULT 0,
    ended_at INTEGER,
    total_ms INTEGER,
    amount INTEGER,
    sale_id INTEGER,
    user_id INTEGER,
    history TEXT NOT NULL DEFAULT '[]',
    note TEXT
  );
  CREATE INDEX idx_sessions_table ON table_sessions(table_id, status);
  CREATE INDEX idx_sessions_time ON table_sessions(started_at);

  CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'menu',
    sort INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    note TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'menu',
    category_id INTEGER REFERENCES categories(id),
    barcode TEXT,
    cost_price INTEGER NOT NULL DEFAULT 0,
    sale_price INTEGER NOT NULL DEFAULT 0,
    stock REAL NOT NULL DEFAULT 0,
    min_stock REAL NOT NULL DEFAULT 0,
    track_stock INTEGER NOT NULL DEFAULT 1,
    unit TEXT NOT NULL DEFAULT 'ədəd',
    image TEXT,
    supplier_id INTEGER REFERENCES suppliers(id),
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX idx_products_barcode ON products(barcode);

  CREATE TABLE stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id),
    type TEXT NOT NULL,
    qty REAL NOT NULL,
    unit_cost INTEGER NOT NULL DEFAULT 0,
    total_cost INTEGER NOT NULL DEFAULT 0,
    stock_after REAL,
    supplier_id INTEGER,
    ref_type TEXT,
    ref_id INTEGER,
    note TEXT,
    user_id INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_mov_product ON stock_movements(product_id, created_at);
  CREATE INDEX idx_mov_time ON stock_movements(created_at);

  CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT NOT NULL,
    session_id INTEGER,
    table_id INTEGER,
    status TEXT NOT NULL DEFAULT 'open',
    customer TEXT,
    note TEXT,
    user_id INTEGER,
    sale_id INTEGER,
    kitchen_sent_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX idx_orders_status ON orders(status);
  CREATE INDEX idx_orders_session ON orders(session_id);

  CREATE TABLE order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'menu',
    qty REAL NOT NULL,
    unit_price INTEGER NOT NULL,
    unit_cost INTEGER NOT NULL DEFAULT 0,
    sent_qty REAL NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE print_services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'print',
    color INTEGER NOT NULL DEFAULT 0,
    paper_size TEXT NOT NULL DEFAULT 'A4',
    price INTEGER NOT NULL,
    unit TEXT NOT NULL DEFAULT 'səhifə',
    active INTEGER NOT NULL DEFAULT 1,
    sort INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE print_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer TEXT,
    file_name TEXT,
    service_id INTEGER,
    service_name TEXT NOT NULL,
    service_type TEXT NOT NULL DEFAULT 'print',
    pages INTEGER NOT NULL DEFAULT 1,
    copies INTEGER NOT NULL DEFAULT 1,
    color INTEGER NOT NULL DEFAULT 0,
    paper_size TEXT NOT NULL DEFAULT 'A4',
    unit_price INTEGER NOT NULL,
    total INTEGER NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'unpaid',
    printed INTEGER NOT NULL DEFAULT 0,
    printer TEXT,
    sale_id INTEGER,
    user_id INTEGER,
    note TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_print_time ON print_jobs(created_at);

  CREATE TABLE shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    status TEXT NOT NULL DEFAULT 'open',
    opened_at INTEGER NOT NULL,
    opened_by INTEGER,
    opening_amount INTEGER NOT NULL DEFAULT 0,
    closed_at INTEGER,
    closed_by INTEGER,
    expected_amount INTEGER,
    counted_amount INTEGER,
    difference INTEGER,
    note TEXT
  );

  CREATE TABLE sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    receipt_no TEXT NOT NULL UNIQUE,
    source TEXT NOT NULL DEFAULT 'quick',
    table_name TEXT,
    session_id INTEGER,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    cost_total INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL,
    cash_amount INTEGER NOT NULL DEFAULT 0,
    card_amount INTEGER NOT NULL DEFAULT 0,
    received INTEGER NOT NULL DEFAULT 0,
    change_amount INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'completed',
    shift_id INTEGER,
    user_id INTEGER,
    user_name TEXT,
    customer TEXT,
    note TEXT,
    void_reason TEXT,
    voided_at INTEGER,
    voided_by INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_sales_time ON sales(created_at);

  CREATE TABLE sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    product_id INTEGER,
    ref_id INTEGER,
    name TEXT NOT NULL,
    qty REAL NOT NULL,
    unit_price INTEGER NOT NULL,
    unit_cost INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    stock_deducted INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX idx_sale_items_sale ON sale_items(sale_id);

  CREATE TABLE cash_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shift_id INTEGER,
    type TEXT NOT NULL,
    method TEXT NOT NULL DEFAULT 'cash',
    amount INTEGER NOT NULL,
    category TEXT,
    note TEXT,
    ref_type TEXT,
    ref_id INTEGER,
    user_id INTEGER,
    user_name TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_cash_shift ON cash_movements(shift_id);
  CREATE INDEX idx_cash_time ON cash_movements(created_at);
  `
];

function migrate(db) {
  db.tx(() => {
    db.db.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)');
    let v = db.value('SELECT version FROM schema_version');
    if (v === null) {
      db.db.exec('INSERT INTO schema_version (version) VALUES (0)');
      v = 0;
    }
    for (let i = v; i < MIGRATIONS.length; i++) {
      db.db.exec(MIGRATIONS[i]);
      db.db.exec('UPDATE schema_version SET version = ' + (i + 1));
    }
  });
}

const REQUIRED_TABLES = ['users', 'settings', 'console_tables', 'products', 'sales', 'shifts'];

module.exports = { migrate, REQUIRED_TABLES, SCHEMA_VERSION: MIGRATIONS.length };
