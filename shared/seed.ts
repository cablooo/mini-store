import { computeTotals, slugify } from './pricing';
import type { CheckoutInput, DeliveryId, OrderItem, OrderStatus, Product } from './types';

type SeedProduct = Omit<Product, 'id' | 'slug' | 'createdAt' | 'active'>;

/** A fictional ceramics studio's catalogue. Art parameters drive the generated SVG illustrations. */
const CATALOGUE: SeedProduct[] = [
  {
    name: 'Ember Mug',
    category: 'mugs',
    description: 'A generous morning mug with a rust glaze that pools into a pale drip at the rim.',
    details: ['Holds 350 ml', 'Stoneware, fired to 1240°C', 'Dishwasher and microwave safe'],
    price: 68,
    compareAt: null,
    stock: 24,
    featured: true,
    art: { shape: 'mug', glaze: '#c4532d', accent: '#f1d9b5', tint: '#3a2119', pattern: 'drip' },
  },
  {
    name: 'Fog Mug',
    category: 'mugs',
    description: 'Oatmeal clay flecked with iron speckles — every one is slightly different.',
    details: ['Holds 300 ml', 'Speckled stoneware', 'Dishwasher safe'],
    price: 62,
    compareAt: null,
    stock: 18,
    featured: false,
    art: { shape: 'mug', glaze: '#d9d2c3', accent: '#5f574d', tint: '#2b2622', pattern: 'speckle' },
  },
  {
    name: 'Tide Tumbler',
    category: 'mugs',
    description: 'A handle-less cup for tea, water or a short espresso, dipped in ocean blue.',
    details: ['Holds 220 ml', 'Stacks neatly', 'Dishwasher safe'],
    price: 48,
    compareAt: 58,
    stock: 30,
    featured: false,
    art: { shape: 'tumbler', glaze: '#e8e0d2', accent: '#2f5d7c', tint: '#1d2a33', pattern: 'dip' },
  },
  {
    name: 'Saffron Tumbler',
    category: 'mugs',
    description: 'Warm yellow glaze with thin hand-painted bands. Pairs well with the Ember Mug.',
    details: ['Holds 220 ml', 'Hand-painted bands', 'Hand wash recommended'],
    price: 52,
    compareAt: null,
    stock: 4,
    featured: false,
    art: { shape: 'tumbler', glaze: '#e3a83b', accent: '#8a4b16', tint: '#33261a', pattern: 'stripe' },
  },
  {
    name: 'Harvest Bowl',
    category: 'bowls',
    description: 'Deep enough for ramen, wide enough for salad. Glossy olive inside and out.',
    details: ['18 cm across', 'Holds 900 ml', 'Oven safe to 220°C'],
    price: 84,
    compareAt: null,
    stock: 16,
    featured: true,
    art: { shape: 'bowl', glaze: '#6f7d3c', accent: '#c9c08a', tint: '#23261a', pattern: 'drip' },
  },
  {
    name: 'Cloud Bowl',
    category: 'bowls',
    description: 'Our bestselling breakfast bowl in a soft satin white.',
    details: ['15 cm across', 'Holds 600 ml', 'Dishwasher safe'],
    price: 58,
    compareAt: null,
    stock: 40,
    featured: false,
    art: { shape: 'bowl', glaze: '#ece6da', accent: '#9a9184', tint: '#262320', pattern: 'speckle' },
  },
  {
    name: 'Indigo Serving Bowl',
    category: 'bowls',
    description: 'A centrepiece bowl with a deep indigo dip and a raw clay foot.',
    details: ['28 cm across', 'Hand wash only', 'Each one is signed'],
    price: 165,
    compareAt: 190,
    stock: 6,
    featured: true,
    art: { shape: 'bowl', glaze: '#d8cdb9', accent: '#283a6b', tint: '#1b1f2e', pattern: 'dip' },
  },
  {
    name: 'Dune Dinner Plate',
    category: 'plates',
    description: 'A matte sand-coloured plate with a slightly raised rim to keep sauces in place.',
    details: ['27 cm across', 'Matte glaze', 'Dishwasher safe'],
    price: 72,
    compareAt: null,
    stock: 36,
    featured: false,
    art: { shape: 'plate', glaze: '#d7b98f', accent: '#8b6a44', tint: '#2c241a', pattern: 'speckle' },
  },
  {
    name: 'Moss Side Plate',
    category: 'plates',
    description: 'Small plate in a mossy green with a glossy pooled centre.',
    details: ['20 cm across', 'Glossy glaze', 'Dishwasher safe'],
    price: 46,
    compareAt: null,
    stock: 0,
    featured: false,
    art: { shape: 'plate', glaze: '#55704f', accent: '#a7bf8c', tint: '#1c241b', pattern: 'drip' },
  },
  {
    name: 'Ribbon Platter',
    category: 'plates',
    description: 'An oversized platter with concentric terracotta rings — made for sharing.',
    details: ['34 cm across', 'Hand wash only', 'Food safe glaze'],
    price: 138,
    compareAt: null,
    stock: 9,
    featured: false,
    art: { shape: 'plate', glaze: '#efe3cf', accent: '#c0603a', tint: '#2e211b', pattern: 'stripe' },
  },
  {
    name: 'Ember Bud Vase',
    category: 'vases',
    description: 'A slim-necked vase for a single stem. Rust glaze breaking to cream at the shoulder.',
    details: ['22 cm tall', 'Watertight', 'Wipe clean'],
    price: 95,
    compareAt: null,
    stock: 12,
    featured: true,
    art: { shape: 'vase', glaze: '#b8492a', accent: '#f0d2a8', tint: '#36201a', pattern: 'drip' },
  },
  {
    name: 'Shore Vase',
    category: 'vases',
    description: 'Tall vase with blue banding inspired by Red Sea shorelines.',
    details: ['30 cm tall', 'Watertight', 'Wipe clean'],
    price: 148,
    compareAt: null,
    stock: 3,
    featured: false,
    art: { shape: 'vase', glaze: '#e9e3d8', accent: '#3b6f8f', tint: '#1c2830', pattern: 'stripe' },
  },
  {
    name: 'Night Teapot',
    category: 'teaware',
    description: 'A 700 ml teapot in near-black tenmoku with a built-in clay strainer.',
    details: ['Holds 700 ml', 'Built-in strainer', 'Hand wash only'],
    price: 210,
    compareAt: null,
    stock: 7,
    featured: true,
    art: { shape: 'teapot', glaze: '#2e2a28', accent: '#b0764a', tint: '#4b3a30', pattern: 'drip' },
  },
  {
    name: 'Mint Pitcher',
    category: 'teaware',
    description: 'A pouring jug for water, milk or flowers, in a cool mint celadon.',
    details: ['Holds 1 litre', 'Dripless spout', 'Dishwasher safe'],
    price: 118,
    compareAt: 135,
    stock: 11,
    featured: false,
    art: { shape: 'pitcher', glaze: '#a9cbb7', accent: '#4f7d68', tint: '#1b2621', pattern: 'speckle' },
  },
  {
    name: 'Terrace Planter',
    category: 'planters',
    description: 'Terracotta-glazed planter with a drainage hole and matching saucer.',
    details: ['14 cm pot', 'Drainage hole + saucer', 'Indoor use'],
    price: 76,
    compareAt: null,
    stock: 20,
    featured: false,
    art: { shape: 'planter', glaze: '#c97a4f', accent: '#8f4a2c', tint: '#2d1f18', pattern: 'stripe' },
  },
  {
    name: 'Chalk Planter',
    category: 'planters',
    description: 'A crisp white planter with a dipped charcoal base.',
    details: ['18 cm pot', 'Drainage hole + saucer', 'Indoor use'],
    price: 92,
    compareAt: null,
    stock: 2,
    featured: false,
    art: { shape: 'planter', glaze: '#efebe3', accent: '#36312d', tint: '#24211f', pattern: 'dip' },
  },
];

export const SEED_PRODUCTS: Omit<Product, 'id'>[] = CATALOGUE.map((p, i) => ({
  ...p,
  slug: slugify(p.name),
  active: true,
  // Stagger creation dates so "newest" sorting is meaningful.
  createdAt: new Date(Date.UTC(2026, 0, 1 + i * 9)).toISOString(),
}));

export const DEMO_ADMIN = { email: 'admin@kiln.store', password: 'admin123' };

const CUSTOMERS = [
  { name: 'Layla Hassan', email: 'layla@example.com', phone: '+966 55 410 2290', city: 'Riyadh' },
  { name: 'Omar Farouk', email: 'omar@example.com', phone: '+966 50 221 9081', city: 'Jeddah' },
  { name: 'Sara Mitchell', email: 'sara@example.com', phone: '+966 54 900 1144', city: 'Dammam' },
  { name: 'Faisal Rahman', email: 'faisal@example.com', phone: '+966 56 300 7712', city: 'Riyadh' },
  { name: 'Nadia Karim', email: 'nadia@example.com', phone: '+966 53 118 4420', city: 'Khobar' },
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SeedOrder {
  createdAt: string;
  status: OrderStatus;
  customer: CheckoutInput['customer'];
  shippingAddress: CheckoutInput['shipping'];
  delivery: DeliveryId;
  payment: CheckoutInput['payment'];
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoCode: string | null;
}

/**
 * Two weeks of plausible order history ending `now`, so the admin dashboard has data.
 * Product ids are 1-based positions in SEED_PRODUCTS.
 */
export function buildSeedOrders(now: Date): SeedOrder[] {
  const rand = mulberry32(42);
  const orders: SeedOrder[] = [];
  for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
    const count = 1 + Math.floor(rand() * 3);
    for (let n = 0; n < count; n++) {
      const customer = CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)];
      const lineCount = 1 + Math.floor(rand() * 3);
      const items: OrderItem[] = [];
      for (let l = 0; l < lineCount; l++) {
        const index = Math.floor(rand() * SEED_PRODUCTS.length);
        const p = SEED_PRODUCTS[index];
        if (items.some((i) => i.productId === index + 1)) continue;
        items.push({ productId: index + 1, name: p.name, price: p.price, quantity: 1 + Math.floor(rand() * 2), art: p.art });
      }
      const delivery: DeliveryId = rand() < 0.25 ? 'express' : 'standard';
      const promo = rand() < 0.2 ? 'WELCOME10' : null;
      const created = new Date(now);
      created.setDate(created.getDate() - daysAgo);
      created.setHours(9 + Math.floor(rand() * 12), Math.floor(rand() * 60), 0, 0);
      if (created > now) created.setTime(now.getTime() - 60_000 * (n + 1));
      const status: OrderStatus =
        daysAgo > 6 ? (rand() < 0.1 ? 'cancelled' : 'delivered') : daysAgo > 2 ? 'shipped' : 'paid';
      orders.push({
        ...computeTotals(items, delivery, promo),
        createdAt: created.toISOString(),
        status,
        customer: { name: customer.name, email: customer.email, phone: customer.phone },
        shippingAddress: { address: `${12 + Math.floor(rand() * 80)} King Abdulaziz Rd`, city: customer.city, postalCode: '12345' },
        delivery,
        payment: { brand: rand() < 0.6 ? 'Visa' : 'Mastercard', last4: String(1000 + Math.floor(rand() * 9000)) },
        items,
      });
    }
  }
  return orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
