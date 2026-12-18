import { DELIVERY_OPTIONS, formatPrice } from '@shared/pricing';
import type { Order } from '@shared/types';
import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { ProductImage } from '../components/ProductImage';
import { Button, Field, Price } from '../components/ui';
import { errorMessage } from '../lib/errors';

function lastOrder(number: string): Order | null {
  try {
    const order = JSON.parse(sessionStorage.getItem('kiln.lastOrder') ?? 'null') as Order | null;
    return order?.number === number ? order : null;
  } catch {
    return null;
  }
}

export default function OrderConfirmation() {
  const { number = '' } = useParams();
  const [order, setOrder] = useState<Order | null>(() => lastOrder(number));
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setOrder(await api.findOrder(number, email));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-5 py-20">
        <h1 className="font-serif text-4xl font-[400] tracking-[-0.025em]">Find your order</h1>
        <p className="mt-3 text-umber">
          Enter the email used for order <span className="font-mono text-ink">{number}</span>.
        </p>
        <form onSubmit={lookup} className="mt-8 space-y-4">
          <Field label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={error ?? undefined} />
          <Button type="submit" loading={busy} className="w-full">
            Look up order
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pt-16 lg:px-8">
      <div className="animate-rise text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-celadon text-paper">
          <Check className="size-7" strokeWidth={2.5} />
        </span>
        <p className="label mt-8">Order {order.number}</p>
        <h1 className="mt-5 font-serif text-4xl leading-[1.05] font-[400] tracking-[-0.025em] md:text-5xl">Thank you, {order.customer.name.split(' ')[0]}.</h1>
        <p className="mx-auto mt-4 max-w-md text-umber">
          We’ve emailed a receipt to <span className="text-ink">{order.customer.email}</span>. Your pieces will be wrapped and on their way{' '}
          {order.delivery === 'express' ? 'tomorrow' : 'within two days'}.
        </p>
      </div>

      <div className="animate-rise mt-12 rounded-3xl border border-line bg-shell p-6 [animation-delay:120ms] sm:p-8">
        <ul className="divide-y divide-line">
          {order.items.map((i) => (
            <li key={i.productId} className="flex items-center gap-4 py-4 first:pt-0">
              <ProductImage art={i.art} seed={i.name} className="h-[70px] w-14 shrink-0 rounded-md" />
              <div className="flex-1">
                <p>{i.name}</p>
                <p className="font-mono text-xs text-umber">
                  {i.quantity} × {formatPrice(i.price)}
                </p>
              </div>
              <Price amount={i.price * i.quantity} className="text-sm" />
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-umber">Subtotal</dt>
            <dd className="font-mono">{formatPrice(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-celadon">
              <dt>Discount ({order.promoCode})</dt>
              <dd className="font-mono">−{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-umber">Shipping · {DELIVERY_OPTIONS[order.delivery].label}</dt>
            <dd className="font-mono">{order.shipping === 0 ? 'Free' : formatPrice(order.shipping)}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-4">
            <dt className="font-serif text-2xl font-[400]">Paid</dt>
            <dd className="font-mono text-lg">{formatPrice(order.total)}</dd>
          </div>
        </dl>
        <div className="mt-6 grid gap-6 border-t border-line pt-6 text-sm sm:grid-cols-2">
          <div>
            <p className="label mb-2">Shipping to</p>
            <p>{order.customer.name}</p>
            <p className="text-umber">
              {order.shippingAddress.address}, {order.shippingAddress.city} {order.shippingAddress.postalCode}
            </p>
          </div>
          <div>
            <p className="label mb-2">Payment</p>
            <p className="text-umber">
              {order.payment.brand} ending in <span className="font-mono text-ink">{order.payment.last4}</span>
            </p>
          </div>
        </div>
      </div>
      <div className="mt-10 text-center">
        <Link to="/" className="inline-flex h-12 items-center rounded-full border border-line px-6 hover:border-ink">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
