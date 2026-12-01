import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { DEMO_ADMIN } from '../../shared/seed';
import { createApp } from '../src/app';
import { openDatabase } from '../src/db';

const db = openDatabase(':memory:');
const app = createApp(db);
let base = '';
let server: ReturnType<typeof app.listen>;

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});
after(() => server.close());

async function call(method: string, path: string, body?: unknown, token?: string) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { status: res.status, body: (await res.json()) as any };
}

const stockOf = (id: number) => (db.prepare('SELECT stock FROM products WHERE id = ?').get(id) as { stock: number }).stock;

const checkout = (items: { productId: number; quantity: number }[], extra: object = {}) => ({
  items,
  customer: { name: 'Test Buyer', email: 'buyer@test.dev', phone: '+966500000000' },
  shipping: { address: '1 Test Street', city: 'Riyadh', postalCode: '12345' },
  delivery: 'standard',
  payment: { brand: 'Visa', last4: '4242' },
  ...extra,
});

async function adminToken() {
  const res = await call('POST', '/admin/login', DEMO_ADMIN);
  assert.equal(res.status, 200);
  return res.body.token as string;
}

describe('catalogue', () => {
  it('filters by category and sorts by price', async () => {
    const res = await call('GET', '/products?category=mugs&sort=price-asc');
    assert.ok(res.body.length >= 3);
    assert.ok(res.body.every((p: { category: string }) => p.category === 'mugs'));
    const prices = res.body.map((p: { price: number }) => p.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  it('returns a product by slug', async () => {
    const res = await call('GET', '/products/ember-mug');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Ember Mug');
  });
});

describe('checkout', () => {
  it('prices the order server-side and decrements stock', async () => {
    const before = stockOf(1);
    // A client-supplied price would be ignored — only ids and quantities are accepted.
    const res = await call('POST', '/orders', checkout([{ productId: 1, quantity: 2 }], { promoCode: 'welcome10' }));
    assert.equal(res.status, 201);
    assert.equal(res.body.subtotal, 136); // 2 × 68
    assert.equal(res.body.discount, 13.6);
    assert.equal(res.body.shipping, 25);
    assert.equal(res.body.total, 147.4);
    assert.equal(res.body.promoCode, 'WELCOME10');
    assert.equal(stockOf(1), before - 2);
  });

  it('gives free standard shipping over the threshold', async () => {
    const res = await call('POST', '/orders', checkout([{ productId: 13, quantity: 2 }])); // 2 × 210
    assert.equal(res.body.shipping, 0);
  });

  it('rejects orders that exceed stock without touching inventory', async () => {
    const before = stockOf(16); // Chalk Planter: 2 in stock
    const res = await call('POST', '/orders', checkout([{ productId: 1, quantity: 1 }, { productId: 16, quantity: 5 }]));
    assert.equal(res.status, 409);
    assert.equal(res.body.error, 'out_of_stock');
    assert.equal(stockOf(16), before);
  });

  it('rejects an unknown promo code', async () => {
    const res = await call('POST', '/orders', checkout([{ productId: 2, quantity: 1 }], { promoCode: 'FREESTUFF' }));
    assert.equal(res.body.error, 'invalid_promo');
  });

  it('lets a customer look up their order only with the matching email', async () => {
    const placed = await call('POST', '/orders', checkout([{ productId: 6, quantity: 1 }]));
    const ok = await call('GET', `/orders/${placed.body.number}?email=buyer@test.dev`);
    assert.equal(ok.status, 200);
    const wrong = await call('GET', `/orders/${placed.body.number}?email=someone@else.dev`);
    assert.equal(wrong.status, 404);
  });
});

describe('admin', () => {
  it('requires a token', async () => {
    assert.equal((await call('GET', '/admin/stats')).status, 401);
  });

  it('restocks items when an order is cancelled', async () => {
    const token = await adminToken();
    const placed = await call('POST', '/orders', checkout([{ productId: 5, quantity: 3 }]));
    const afterOrder = stockOf(5);
    const res = await call('PATCH', `/admin/orders/${placed.body.id}`, { status: 'cancelled' }, token);
    assert.equal(res.body.status, 'cancelled');
    assert.equal(stockOf(5), afterOrder + 3);
  });

  it('creates a product with a generated slug', async () => {
    const token = await adminToken();
    const res = await call(
      'POST',
      '/admin/products',
      {
        name: 'Test Cup',
        category: 'mugs',
        price: 40,
        stock: 5,
        art: { shape: 'tumbler', pattern: 'plain', glaze: '#ffffff', accent: '#000000', tint: '#222222' },
      },
      token,
    );
    assert.equal(res.status, 201);
    assert.equal(res.body.slug, 'test-cup');
  });
});
