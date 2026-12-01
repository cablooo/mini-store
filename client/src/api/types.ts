import type { AdminStats, CheckoutInput, Order, OrderStatus, Product, ProductInput, ProductQuery } from '@shared/types';

/** Everything the UI needs from the backend — implemented over HTTP and, for the static demo, in the browser. */
export interface StoreApi {
  products(query: ProductQuery): Promise<Product[]>;
  product(slug: string): Promise<Product>;
  placeOrder(input: CheckoutInput): Promise<Order>;
  findOrder(number: string, email: string): Promise<Order>;

  admin: {
    login(email: string, password: string): Promise<{ token: string; email: string }>;
    stats(): Promise<AdminStats>;
    products(): Promise<Product[]>;
    createProduct(input: ProductInput): Promise<Product>;
    updateProduct(id: number, input: ProductInput): Promise<Product>;
    orders(status?: OrderStatus): Promise<Order[]>;
    setOrderStatus(id: number, status: OrderStatus): Promise<Order>;
  };
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'ApiError';
  }
}

export const ADMIN_TOKEN_KEY = 'kiln.adminToken';
