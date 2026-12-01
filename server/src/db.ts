import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import { DEMO_ADMIN, SEED_PRODUCTS, buildSeedOrders } from '../../shared/seed';

export type DB = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS admins (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  category    TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  details     TEXT    NOT NULL DEFAULT '[]',   -- JSON string[]
  price       REAL    NOT NULL CHECK (price >= 0),
  compare_at  REAL,
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  featured    INTEGER NOT NULL DEFAULT 0,
  active      INTEGER NOT NULL DEFAULT 1,
  art         TEXT    NOT NULL,                -- JSON ProductArt
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  status           TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'shipped', 'delivered', 'cancelled')),
  customer_name    TEXT NOT NULL,
  customer_email   TEXT NOT NULL,
  customer_phone   TEXT NOT NULL,
  address          TEXT NOT NULL,
  city             TEXT NOT NULL,
  postal_code      TEXT NOT NULL,
  delivery         TEXT NOT NULL,
  payment_brand    TEXT NOT NULL,
  payment_last4    TEXT NOT NULL,
  subtotal         REAL NOT NULL,
  discount         REAL NOT NULL,
  shipping         REAL NOT NULL,
  total            REAL NOT NULL,
  promo_code       TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  name       TEXT    NOT NULL,   -- snapshot at time of purchase
  price      REAL    NOT NULL,   -- snapshot at time of purchase
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  art        TEXT    NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS ix_products_category ON products (category);
CREATE INDEX IF NOT EXISTS ix_orders_created ON orders (created_at);
`;

export function openDatabase(file: string, now = new Date()): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number };
  if (n === 0) seed(db, now);
  return db;
}

function seed(db: DB, now: Date) {
  const insertProduct = db.prepare(
    `INSERT INTO products (slug, name, category, description, details, price, compare_at, stock, featured, active, art, created_at)
     VALUES (@slug, @name, @category, @description, @details, @price, @compareAt, @stock, @featured, @active, @art, @createdAt)`,
  );
  const insertOrder = db.prepare(
    `INSERT INTO orders (status, customer_name, customer_email, customer_phone, address, city, postal_code, delivery,
       payment_brand, payment_last4, subtotal, discount, shipping, total, promo_code, created_at)
     VALUES (@status, @name, @email, @phone, @address, @city, @postalCode, @delivery, @brand, @last4,
       @subtotal, @discount, @shipping, @total, @promoCode, @createdAt)`,
  );
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, name, price, quantity, art) VALUES (?, ?, ?, ?, ?, ?)',
  );

  db.transaction(() => {
    db.prepare('INSERT INTO admins (email, password_hash) VALUES (?, ?)').run(
      DEMO_ADMIN.email,
      bcrypt.hashSync(DEMO_ADMIN.password, 10),
    );
    for (const p of SEED_PRODUCTS) {
      insertProduct.run({
        ...p,
        details: JSON.stringify(p.details),
        art: JSON.stringify(p.art),
        featured: p.featured ? 1 : 0,
        active: p.active ? 1 : 0,
      });
    }
    for (const o of buildSeedOrders(now)) {
      const { lastInsertRowid } = insertOrder.run({
        ...o,
        ...o.customer,
        ...o.shippingAddress,
        ...o.payment,
      });
      for (const i of o.items) {
        insertItem.run(lastInsertRowid, i.productId, i.name, i.price, i.quantity, JSON.stringify(i.art));
      }
    }
  })();
}
