import { MAX_QUANTITY_PER_LINE } from '@shared/pricing';
import type { Product } from '@shared/types';
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

/** A cart line keeps a snapshot of what the shopper saw; the server re-prices at checkout. */
export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  price: number;
  stock: number;
  art: Product['art'];
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const CartContext = createContext<Cart | null>(null);
const STORAGE_KEY = 'kiln.cart';

function load(): CartItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const clampQty = (q: number, stock: number) => Math.max(1, Math.min(q, stock, MAX_QUANTITY_PER_LINE));

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load);
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const add = useCallback((product: Product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, stock: product.stock, quantity: clampQty(i.quantity + quantity, product.stock) } : i,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          stock: product.stock,
          art: product.art,
          quantity: clampQty(quantity, product.stock),
        },
      ];
    });
    setOpen(true);
  }, []);

  const setQuantity = useCallback((productId: number, quantity: number) => {
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: clampQty(quantity, i.stock) } : i)));
  }, []);

  const remove = useCallback((productId: number) => setItems((prev) => prev.filter((i) => i.productId !== productId)), []);
  const clear = useCallback(() => setItems([]), []);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  const value = useMemo<Cart>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
      isOpen,
      open,
      close,
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, isOpen, open, close, add, setQuantity, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
