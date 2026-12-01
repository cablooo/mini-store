import { AppError } from './errors';
import { MAX_QUANTITY_PER_LINE, computeTotals } from './pricing';
import type { CheckoutInput, Order, OrderItem, OrderStatus, Product } from './types';

/** Storage operations the checkout rules need. Implemented with SQLite (server) and localStorage (demo). */
export interface CheckoutStore {
  findProduct(id: number): Product | undefined;
  /** Runs `fn` atomically (a SQLite transaction on the server). */
  transaction<T>(fn: () => T): T;
  adjustStock(productId: number, delta: number): void;
  insertOrder(order: Omit<Order, 'id' | 'number' | 'createdAt'>): Order;
  findOrder(id: number): Order | undefined;
  setOrderStatus(id: number, status: OrderStatus): void;
}

/** Merges duplicate lines and validates quantities. */
function normalizeLines(items: CheckoutInput['items']) {
  const merged = new Map<number, number>();
  for (const { productId, quantity } of items) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new AppError(400, 'invalid_quantity');
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  if (merged.size === 0) throw new AppError(400, 'empty_cart');
  return [...merged].map(([productId, quantity]) => {
    if (quantity > MAX_QUANTITY_PER_LINE) throw new AppError(400, 'invalid_quantity');
    return { productId, quantity };
  });
}

export function createCheckoutService(store: CheckoutStore) {
  return {
    /**
     * Places an order. Prices come from the catalogue, never from the client,
     * and stock is checked and decremented inside one transaction.
     */
    placeOrder(input: CheckoutInput): Order {
      const lines = normalizeLines(input.items);
      return store.transaction(() => {
        const items: OrderItem[] = lines.map(({ productId, quantity }) => {
          const product = store.findProduct(productId);
          if (!product || !product.active) {
            throw new AppError(400, 'product_unavailable', `Product ${productId} is no longer available.`);
          }
          if (product.stock < quantity) {
            throw new AppError(409, 'out_of_stock', `Only ${product.stock} × ${product.name} left in stock.`);
          }
          return { productId, name: product.name, price: product.price, quantity, art: product.art };
        });

        items.forEach((i) => store.adjustStock(i.productId, -i.quantity));
        const totals = computeTotals(items, input.delivery, input.promoCode);
        if (input.promoCode?.trim() && !totals.promoCode) throw new AppError(400, 'invalid_promo');

        return store.insertOrder({
          ...totals,
          status: 'paid',
          customer: input.customer,
          shippingAddress: input.shipping,
          delivery: input.delivery,
          payment: input.payment,
          items,
        });
      });
    },

    /** Changes order status; cancelling returns the items to stock. */
    updateStatus(orderId: number, status: OrderStatus): Order {
      return store.transaction(() => {
        const order = store.findOrder(orderId);
        if (!order) throw new AppError(404, 'order_not_found');
        if (order.status === status) return order;
        if (order.status === 'cancelled') throw new AppError(400, 'order_cancelled');
        if (status === 'cancelled') order.items.forEach((i) => store.adjustStock(i.productId, i.quantity));
        store.setOrderStatus(orderId, status);
        return store.findOrder(orderId)!;
      });
    },
  };
}

export type CheckoutService = ReturnType<typeof createCheckoutService>;

export function orderNumber(id: number): string {
  return `KLN-${String(1000 + id)}`;
}
