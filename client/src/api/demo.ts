/**
 * In-browser implementation of the store API for the static GitHub Pages build.
 * Data lives in localStorage, seeded from the same fixtures as SQLite, and orders
 * go through the same shared checkout rules (server-side pricing, stock checks).
 */
import { createCheckoutService, orderNumber, type CheckoutStore } from '@shared/checkout';
import { AppError } from '@shared/errors';
import { slugify } from '@shared/pricing';
import { DEMO_ADMIN, SEED_PRODUCTS, buildSeedOrders } from '@shared/seed';
import { computeStats, queryProducts } from '@shared/stats';
import type { Order, Product } from '@shared/types';
import { ADMIN_TOKEN_KEY, ApiError, type StoreApi } from './types';

// Bumped whenever the seed catalogue changes (v3: product photos), so saved demo data is reseeded.
const STORE_KEY = 'kiln.demo.v3';
try {
  localStorage.removeItem('kiln.demo.v1');
  localStorage.removeItem('kiln.demo.v2');
} catch {
  // Storage can be unavailable (private mode); nothing to clean up then.
}

interface DemoState {
  products: Product[];
  orders: Order[];
}

function initialState(): DemoState {
  const products = SEED_PRODUCTS.map((p, i) => ({ ...p, id: i + 1 }));
  const orders = buildSeedOrders(new Date()).map((o, i) => ({ ...o, id: i + 1, number: orderNumber(i + 1) }));
  return { products, orders };
}

let cache: DemoState | undefined;
function db(): DemoState {
  if (!cache) {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      cache = raw ? (JSON.parse(raw) as DemoState) : undefined;
    } catch {
      cache = undefined;
    }
    if (!cache) {
      cache = initialState();
      save();
    }
  }
  return cache;
}
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(cache));
}
const nextId = (rows: { id: number }[]) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;

const store: CheckoutStore = {
  findProduct: (id) => db().products.find((p) => p.id === id),
  // Snapshot + restore gives the same all-or-nothing behaviour as a SQLite transaction.
  transaction(fn) {
    const snapshot = structuredClone(db());
    try {
      const result = fn();
      save();
      return result;
    } catch (err) {
      cache = snapshot;
      throw err;
    }
  },
  adjustStock(productId, delta) {
    const p = db().products.find((x) => x.id === productId);
    if (p) p.stock += delta;
  },
  insertOrder(o) {
    const id = nextId(db().orders);
    const order: Order = { ...o, id, number: orderNumber(id), createdAt: new Date().toISOString() };
    db().orders.push(order);
    return order;
  },
  findOrder: (id) => db().orders.find((o) => o.id === id),
  setOrderStatus(id, status) {
    const o = db().orders.find((x) => x.id === id);
    if (o) o.status = status;
  },
};

const checkout = createCheckoutService(store);

async function run<T>(fn: () => T): Promise<T> {
  await new Promise((r) => setTimeout(r, 150 + Math.random() * 200));
  try {
    return structuredClone(fn());
  } catch (err) {
    if (err instanceof AppError) throw new ApiError(err.status, err.code, err.message);
    throw err;
  }
}

function requireAdmin() {
  if (localStorage.getItem(ADMIN_TOKEN_KEY) !== 'demo-admin') throw new AppError(401, 'unauthorized');
}

export const demoApi: StoreApi = {
  products: (query) => run(() => queryProducts(db().products, query)),
  product: (slug) =>
    run(() => {
      const p = db().products.find((x) => x.slug === slug && x.active);
      if (!p) throw new AppError(404, 'product_not_found', 'This product doesn’t exist or is no longer sold.');
      return p;
    }),
  placeOrder: (input) => run(() => checkout.placeOrder(input)),
  findOrder: (number, email) =>
    run(() => {
      const o = db().orders.find((x) => x.number === number.toUpperCase());
      if (!o || o.customer.email.toLowerCase() !== email.trim().toLowerCase()) throw new AppError(404, 'order_not_found');
      return o;
    }),

  admin: {
    login: (email, password) =>
      run(() => {
        if (email.trim().toLowerCase() !== DEMO_ADMIN.email || password !== DEMO_ADMIN.password) {
          throw new AppError(401, 'invalid_credentials', 'Email or password is incorrect.');
        }
        return { token: 'demo-admin', email: DEMO_ADMIN.email };
      }),
    stats: () =>
      run(() => {
        requireAdmin();
        return computeStats(db().orders, db().products);
      }),
    products: () =>
      run(() => {
        requireAdmin();
        return [...db().products].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }),
    createProduct: (input) =>
      run(() => {
        requireAdmin();
        const slug = input.slug || slugify(input.name);
        if (db().products.some((p) => p.slug === slug)) throw new AppError(409, 'conflict', 'A product with that slug already exists.');
        const product: Product = { ...input, slug, id: nextId(db().products), createdAt: new Date().toISOString() };
        db().products.push(product);
        save();
        return product;
      }),
    updateProduct: (id, input) =>
      run(() => {
        requireAdmin();
        const i = db().products.findIndex((p) => p.id === id);
        if (i < 0) throw new AppError(404, 'product_not_found');
        const slug = input.slug || slugify(input.name);
        if (db().products.some((p) => p.slug === slug && p.id !== id)) {
          throw new AppError(409, 'conflict', 'A product with that slug already exists.');
        }
        db().products[i] = { ...db().products[i], ...input, slug };
        save();
        return db().products[i];
      }),
    orders: (status) =>
      run(() => {
        requireAdmin();
        return db()
          .orders.filter((o) => !status || o.status === status)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }),
    setOrderStatus: (id, status) =>
      run(() => {
        requireAdmin();
        return checkout.updateStatus(id, status);
      }),
  },
};

export function resetDemoData() {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem('kiln.cart');
  location.reload();
}
