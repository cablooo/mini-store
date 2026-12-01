import { ADMIN_TOKEN_KEY, ApiError, type StoreApi } from './types';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token && path.startsWith('/admin') ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Can’t reach the server. Is the API running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'server_error', data.message);
  return data as T;
}

const qs = (params: object) => {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
  return entries.length ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)]))}` : '';
};

export const httpApi: StoreApi = {
  products: (query) => request('GET', `/products${qs(query)}`),
  product: (slug) => request('GET', `/products/${encodeURIComponent(slug)}`),
  placeOrder: (input) => request('POST', '/orders', input),
  findOrder: (number, email) => request('GET', `/orders/${encodeURIComponent(number)}${qs({ email })}`),
  admin: {
    login: (email, password) => request('POST', '/admin/login', { email, password }),
    stats: () => request('GET', '/admin/stats'),
    products: () => request('GET', '/admin/products'),
    createProduct: (input) => request('POST', '/admin/products', input),
    updateProduct: (id, input) => request('PUT', `/admin/products/${id}`, input),
    orders: (status) => request('GET', `/admin/orders${qs({ status })}`),
    setOrderStatus: (id, status) => request('PATCH', `/admin/orders/${id}`, { status }),
  },
};
