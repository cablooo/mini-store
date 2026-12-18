export const CATEGORIES = [
  { id: 'mugs', name: 'Mugs & Cups' },
  { id: 'bowls', name: 'Bowls' },
  { id: 'plates', name: 'Plates' },
  { id: 'vases', name: 'Vases' },
  { id: 'teaware', name: 'Teaware' },
  { id: 'planters', name: 'Planters' },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]['id'];

export const SHAPES = ['mug', 'tumbler', 'bowl', 'plate', 'vase', 'teapot', 'pitcher', 'planter'] as const;
export type Shape = (typeof SHAPES)[number];

export const PATTERNS = ['plain', 'drip', 'speckle', 'stripe', 'dip'] as const;
export type Pattern = (typeof PATTERNS)[number];

/** Parameters for the generated SVG product illustration. */
export interface ProductArt {
  shape: Shape;
  glaze: string;
  accent: string;
  tint: string;
  pattern: Pattern;
  /** Product photo (a path under the client's public folder, or an https URL). The drawing is the fallback. */
  photo?: string;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: CategoryId;
  description: string;
  details: string[];
  price: number;
  /** Original price when on sale. */
  compareAt: number | null;
  stock: number;
  featured: boolean;
  active: boolean;
  art: ProductArt;
  createdAt: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'slug'> & { slug?: string };

export const ORDER_STATUSES = ['paid', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type DeliveryId = 'standard' | 'express';

export interface CartLine {
  productId: number;
  quantity: number;
}

export interface CheckoutInput {
  items: CartLine[];
  customer: { name: string; email: string; phone: string };
  shipping: { address: string; city: string; postalCode: string };
  delivery: DeliveryId;
  promoCode?: string;
  /** Card details never leave the browser — only brand and last four digits. */
  payment: { brand: string; last4: string };
}

export interface OrderItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  art: ProductArt;
}

export interface Totals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoCode: string | null;
}

export interface Order extends Totals {
  id: number;
  number: string;
  status: OrderStatus;
  createdAt: string;
  customer: CheckoutInput['customer'];
  shippingAddress: CheckoutInput['shipping'];
  delivery: DeliveryId;
  payment: CheckoutInput['payment'];
  items: OrderItem[];
}

export interface AdminStats {
  revenue: number;
  orderCount: number;
  averageOrder: number;
  unitsSold: number;
  revenueByDay: { date: string; revenue: number }[];
  topProducts: { productId: number; name: string; units: number; revenue: number }[];
  lowStock: { productId: number; name: string; stock: number }[];
}

export interface ProductQuery {
  category?: CategoryId;
  q?: string;
  sort?: 'featured' | 'price-asc' | 'price-desc' | 'newest';
}
