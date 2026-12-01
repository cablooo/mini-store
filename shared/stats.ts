import type { AdminStats, Order, Product } from './types';

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Dashboard numbers from raw orders/products — shared so the demo and the server agree exactly. */
export function computeStats(orders: Order[], products: Product[], now = new Date(), days = 14): AdminStats {
  const valid = orders.filter((o) => o.status !== 'cancelled');
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  const unitsSold = valid.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0);

  const byDay = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    byDay.set(dayKey(d.toISOString()), 0);
  }
  for (const o of valid) {
    const k = dayKey(o.createdAt);
    if (byDay.has(k)) byDay.set(k, byDay.get(k)! + o.total);
  }

  const productTotals = new Map<number, { name: string; units: number; revenue: number }>();
  for (const o of valid) {
    for (const i of o.items) {
      const t = productTotals.get(i.productId) ?? { name: i.name, units: 0, revenue: 0 };
      t.units += i.quantity;
      t.revenue += i.price * i.quantity;
      productTotals.set(i.productId, t);
    }
  }

  return {
    revenue: Math.round(revenue * 100) / 100,
    orderCount: valid.length,
    averageOrder: valid.length ? Math.round((revenue / valid.length) * 100) / 100 : 0,
    unitsSold,
    revenueByDay: [...byDay].map(([date, rev]) => ({ date, revenue: Math.round(rev * 100) / 100 })),
    topProducts: [...productTotals]
      .map(([productId, t]) => ({ productId, ...t }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5),
    lowStock: products
      .filter((p) => p.active && p.stock <= 5)
      .sort((a, b) => a.stock - b.stock)
      .map((p) => ({ productId: p.id, name: p.name, stock: p.stock })),
  };
}

/** Catalogue filtering/sorting shared by the API and the demo. */
export function queryProducts(
  products: Product[],
  { category, q, sort = 'featured' }: { category?: string; q?: string; sort?: string },
): Product[] {
  const needle = q?.trim().toLowerCase();
  const list = products.filter(
    (p) =>
      p.active &&
      (!category || p.category === category) &&
      (!needle || p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle)),
  );
  const sorters: Record<string, (a: Product, b: Product) => number> = {
    featured: (a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  return list.sort(sorters[sort] ?? sorters.featured);
}
