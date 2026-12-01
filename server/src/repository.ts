import type { CheckoutStore } from '../../shared/checkout';
import { orderNumber } from '../../shared/checkout';
import type { Order, OrderStatus, Product, ProductInput, ProductQuery } from '../../shared/types';
import type { DB } from './db';

interface ProductRow {
  id: number;
  slug: string;
  name: string;
  category: Product['category'];
  description: string;
  details: string;
  price: number;
  compare_at: number | null;
  stock: number;
  featured: number;
  active: number;
  art: string;
  created_at: string;
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  category: r.category,
  description: r.description,
  details: JSON.parse(r.details),
  price: r.price,
  compareAt: r.compare_at,
  stock: r.stock,
  featured: r.featured === 1,
  active: r.active === 1,
  art: JSON.parse(r.art),
  createdAt: r.created_at,
});

interface OrderRow {
  id: number;
  status: OrderStatus;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address: string;
  city: string;
  postal_code: string;
  delivery: Order['delivery'];
  payment_brand: string;
  payment_last4: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promo_code: string | null;
  created_at: string;
}

const SORTS: Record<NonNullable<ProductQuery['sort']>, string> = {
  featured: 'featured DESC, id ASC',
  'price-asc': 'price ASC',
  'price-desc': 'price DESC',
  newest: 'created_at DESC',
};

export function createRepository(db: DB) {
  const itemsFor = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid');

  function hydrateOrder(r: OrderRow): Order {
    const items = (itemsFor.all(r.id) as { product_id: number; name: string; price: number; quantity: number; art: string }[]).map(
      (i) => ({ productId: i.product_id, name: i.name, price: i.price, quantity: i.quantity, art: JSON.parse(i.art) }),
    );
    return {
      id: r.id,
      number: orderNumber(r.id),
      status: r.status,
      createdAt: r.created_at,
      customer: { name: r.customer_name, email: r.customer_email, phone: r.customer_phone },
      shippingAddress: { address: r.address, city: r.city, postalCode: r.postal_code },
      delivery: r.delivery,
      payment: { brand: r.payment_brand, last4: r.payment_last4 },
      subtotal: r.subtotal,
      discount: r.discount,
      shipping: r.shipping,
      total: r.total,
      promoCode: r.promo_code,
      items,
    };
  }

  const repo = {
    /* ---------- catalogue ---------- */
    listProducts({ category, q, sort = 'featured' }: ProductQuery, includeInactive = false): Product[] {
      const where: string[] = [];
      const params: unknown[] = [];
      if (!includeInactive) where.push('active = 1');
      if (category) (where.push('category = ?'), params.push(category));
      if (q?.trim()) {
        where.push('(name LIKE ? OR description LIKE ?)');
        params.push(`%${q.trim()}%`, `%${q.trim()}%`);
      }
      const sql = `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${SORTS[sort] ?? SORTS.featured}`;
      return (db.prepare(sql).all(...params) as ProductRow[]).map(toProduct);
    },
    findProduct(id: number): Product | undefined {
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as ProductRow | undefined;
      return row && toProduct(row);
    },
    findProductBySlug(slug: string): Product | undefined {
      const row = db.prepare('SELECT * FROM products WHERE slug = ?').get(slug) as ProductRow | undefined;
      return row && toProduct(row);
    },
    saveProduct(input: ProductInput & { slug: string }, id?: number): Product {
      const params = {
        ...input,
        details: JSON.stringify(input.details),
        art: JSON.stringify(input.art),
        featured: input.featured ? 1 : 0,
        active: input.active ? 1 : 0,
      };
      if (id) {
        db.prepare(
          `UPDATE products SET slug=@slug, name=@name, category=@category, description=@description, details=@details,
             price=@price, compare_at=@compareAt, stock=@stock, featured=@featured, active=@active, art=@art WHERE id=@id`,
        ).run({ ...params, id });
        return repo.findProduct(id)!;
      }
      const info = db
        .prepare(
          `INSERT INTO products (slug, name, category, description, details, price, compare_at, stock, featured, active, art)
           VALUES (@slug, @name, @category, @description, @details, @price, @compareAt, @stock, @featured, @active, @art)`,
        )
        .run(params);
      return repo.findProduct(Number(info.lastInsertRowid))!;
    },

    /* ---------- orders ---------- */
    findOrder(id: number): Order | undefined {
      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as OrderRow | undefined;
      return row && hydrateOrder(row);
    },
    listOrders(status?: OrderStatus): Order[] {
      const rows = status
        ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC').all(status)
        : db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
      return (rows as OrderRow[]).map(hydrateOrder);
    },
    findAdminByEmail(email: string) {
      return db.prepare('SELECT * FROM admins WHERE email = ?').get(email) as
        | { id: number; email: string; password_hash: string }
        | undefined;
    },
  };

  /** The storage interface the shared checkout rules run against. */
  const checkoutStore: CheckoutStore = {
    findProduct: repo.findProduct,
    transaction: (fn) => db.transaction(fn)(),
    adjustStock(productId, delta) {
      db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(delta, productId);
    },
    insertOrder(o) {
      const info = db
        .prepare(
          `INSERT INTO orders (status, customer_name, customer_email, customer_phone, address, city, postal_code, delivery,
             payment_brand, payment_last4, subtotal, discount, shipping, total, promo_code)
           VALUES (@status, @name, @email, @phone, @address, @city, @postalCode, @delivery, @brand, @last4,
             @subtotal, @discount, @shipping, @total, @promoCode)`,
        )
        .run({ ...o, ...o.customer, ...o.shippingAddress, ...o.payment });
      const orderId = Number(info.lastInsertRowid);
      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, product_id, name, price, quantity, art) VALUES (?, ?, ?, ?, ?, ?)',
      );
      o.items.forEach((i) => insertItem.run(orderId, i.productId, i.name, i.price, i.quantity, JSON.stringify(i.art)));
      return repo.findOrder(orderId)!;
    },
    findOrder: repo.findOrder,
    setOrderStatus(id, status) {
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    },
  };

  return { ...repo, checkoutStore };
}

export type Repository = ReturnType<typeof createRepository>;
