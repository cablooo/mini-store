import type { DeliveryId, Totals } from './types';

export const CURRENCY = 'SAR';
export const FREE_SHIPPING_THRESHOLD = 250;
export const MAX_QUANTITY_PER_LINE = 10;

export const DELIVERY_OPTIONS: Record<DeliveryId, { label: string; eta: string; price: number }> = {
  standard: { label: 'Standard', eta: '3–5 business days', price: 25 },
  express: { label: 'Express', eta: 'Next business day', price: 45 },
};

/** Promo codes: percentage off the subtotal. */
export const PROMO_CODES: Record<string, { percent: number; description: string }> = {
  WELCOME10: { percent: 10, description: '10% off your first order' },
  KILN20: { percent: 20, description: '20% off — studio sale' },
};

export function normalizePromo(code: string | undefined | null): string | null {
  const c = code?.trim().toUpperCase();
  return c && PROMO_CODES[c] ? c : null;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Order totals. Used by the cart UI for display *and* by the server when the order
 * is placed, so the customer always sees exactly what they'll be charged.
 * Standard shipping is free above the threshold (measured after discounts).
 */
export function computeTotals(
  lines: { price: number; quantity: number }[],
  delivery: DeliveryId,
  promoCode?: string | null,
): Totals {
  const subtotal = round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
  const promo = normalizePromo(promoCode);
  const discount = promo ? round((subtotal * PROMO_CODES[promo].percent) / 100) : 0;
  const afterDiscount = subtotal - discount;
  const base = DELIVERY_OPTIONS[delivery].price;
  const shipping =
    subtotal === 0 ? 0 : delivery === 'standard' && afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : base;
  return { subtotal, discount, shipping, total: round(afterDiscount + shipping), promoCode: promo };
}

export function formatPrice(amount: number): string {
  const fraction = Number.isInteger(amount) ? 0 : 2;
  return `${CURRENCY} ${amount.toLocaleString('en-US', { minimumFractionDigits: fraction, maximumFractionDigits: fraction })}`;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
