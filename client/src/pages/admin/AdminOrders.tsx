import { DELIVERY_OPTIONS, formatPrice } from '@shared/pricing';
import { ORDER_STATUSES, type Order, type OrderStatus } from '@shared/types';
import { ChevronDown } from 'lucide-react';
import { Fragment, useState } from 'react';
import { api } from '../../api';
import { ProductImage } from '../../components/ProductImage';
import { Empty, ErrorNote, Spinner } from '../../components/ui';
import { cx } from '../../lib/cx';
import { errorMessage } from '../../lib/errors';
import { useAdminData } from './useAdminData';

const STATUS_TONE: Record<OrderStatus, string> = {
  paid: 'text-ochre border-ochre/40',
  shipped: 'text-cobalt border-cobalt/40',
  delivered: 'text-celadon border-celadon/40',
  cancelled: 'text-umber border-line line-through',
};

export default function AdminOrders() {
  const [status, setStatus] = useState<OrderStatus | undefined>();
  const orders = useAdminData(() => api.admin.orders(status), [status]);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function changeStatus(order: Order, next: OrderStatus) {
    if (next === 'cancelled' && !confirm(`Cancel ${order.number}? Its items will be returned to stock.`)) return;
    setError(null);
    try {
      const updated = await api.admin.setOrderStatus(order.id, next);
      orders.mutate((prev = []) =>
        prev.map((o) => (o.id === updated.id ? updated : o)).filter((o) => !status || o.status === status),
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-[400] tracking-[-0.025em]">Orders</h1>
        <div className="flex flex-wrap gap-2">
          {[undefined, ...ORDER_STATUSES].map((s) => (
            <button
              key={s ?? 'all'}
              onClick={() => setStatus(s)}
              className={cx(
                'rounded-full border px-3.5 py-1.5 text-sm capitalize transition',
                status === s ? 'border-ink bg-ink text-paper' : 'border-line text-umber hover:text-ink',
              )}
            >
              {s ?? 'All'}
            </button>
          ))}
        </div>
      </header>

      {error && <p className="rounded-xl border border-oxide/30 bg-oxide/10 px-4 py-3 text-sm text-oxide">{error}</p>}
      {orders.error != null && <ErrorNote error={orders.error} onRetry={orders.reload} />}

      {orders.loading ? (
        <Spinner />
      ) : orders.data?.length === 0 ? (
        <Empty title="No orders here." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-shell">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-line">
                  {['Order', 'Date', 'Customer', 'Items', 'Total', 'Status', ''].map((h) => (
                    <th key={h} className="label px-5 py-3 text-start font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.data?.map((o) => (
                  <Fragment key={o.id}>
                    <tr className="transition hover:bg-sand/50">
                      <td className="px-5 py-3 font-mono">{o.number}</td>
                      <td className="px-5 py-3 whitespace-nowrap text-umber">
                        {new Date(o.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-5 py-3">
                        <p>{o.customer.name}</p>
                        <p className="text-xs text-umber">{o.shippingAddress.city}</p>
                      </td>
                      <td className="px-5 py-3 font-mono text-umber">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                      <td className="px-5 py-3 font-mono">{formatPrice(o.total)}</td>
                      <td className="px-5 py-3">
                        <select
                          aria-label={`Status of ${o.number}`}
                          value={o.status}
                          disabled={o.status === 'cancelled'}
                          onChange={(e) => changeStatus(o, e.target.value as OrderStatus)}
                          className={cx(
                            'h-8 cursor-pointer rounded-full border bg-transparent px-3 font-mono text-xs capitalize focus:outline-none disabled:cursor-not-allowed',
                            STATUS_TONE[o.status],
                          )}
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s} className="bg-shell text-ink">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3 text-end">
                        <button
                          onClick={() => setOpen(open === o.id ? null : o.id)}
                          aria-expanded={open === o.id}
                          aria-label={`Details for ${o.number}`}
                          className="inline-grid size-8 place-items-center rounded-full text-umber hover:bg-sand hover:text-ink"
                        >
                          <ChevronDown className={cx('size-4 transition', open === o.id && 'rotate-180')} />
                        </button>
                      </td>
                    </tr>
                    {open === o.id && (
                      <tr className="bg-paper/40">
                        <td colSpan={7} className="px-5 py-5">
                          <div className="grid gap-6 md:grid-cols-[1.4fr_1fr_1fr]">
                            <ul className="space-y-3">
                              {o.items.map((i) => (
                                <li key={i.productId} className="flex items-center gap-3">
                                  <ProductImage art={i.art} seed={i.name} className="size-10 rounded-lg" />
                                  <span className="flex-1">{i.name}</span>
                                  <span className="font-mono text-umber">
                                    {i.quantity} × {formatPrice(i.price)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <div className="space-y-1">
                              <p className="label mb-2">Ship to</p>
                              <p>{o.customer.name}</p>
                              <p className="text-umber">
                                {o.shippingAddress.address}, {o.shippingAddress.city} {o.shippingAddress.postalCode}
                              </p>
                              <p className="text-umber">
                                {o.customer.email} · {o.customer.phone}
                              </p>
                            </div>
                            <div className="space-y-1 font-mono text-xs text-umber">
                              <p className="label mb-2">Payment</p>
                              <p>
                                {o.payment.brand} ·· {o.payment.last4}
                              </p>
                              <p>{DELIVERY_OPTIONS[o.delivery].label} delivery</p>
                              {o.promoCode && <p>Promo {o.promoCode} (−{formatPrice(o.discount)})</p>}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
