import { FREE_SHIPPING_THRESHOLD, formatPrice } from '@shared/pricing';
import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../lib/useCart';
import { ProductImage } from './ProductImage';
import { Button, Price, QuantityStepper } from './ui';

export function CartDrawer() {
  const cart = useCart();
  const navigate = useNavigate();
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal);
  const progress = Math.min(100, (cart.subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const { isOpen, close } = cart;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <button aria-label="Close bag" className="animate-fade absolute inset-0 bg-ink/35 backdrop-blur-[3px]" onClick={close} />
      <aside className="animate-slide-in absolute inset-y-0 end-0 flex w-full max-w-md flex-col border-s border-line bg-shell shadow-[-24px_0_60px_-30px_rgba(31,24,19,.35)]">
        <header className="flex items-center justify-between px-7 pt-7 pb-5">
          <h2 className="font-serif text-3xl leading-none font-[400] tracking-[-0.02em]">
            Your bag <span className="font-sans text-base font-normal tracking-normal text-umber tabular-nums">({cart.count})</span>
          </h2>
          <button
            onClick={close}
            className="grid size-10 place-items-center rounded-full border border-line transition hover:border-ink"
            aria-label="Close bag"
          >
            <X className="size-4" />
          </button>
        </header>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-7 text-center">
            <ShoppingBag className="size-10 text-umber" strokeWidth={1.2} />
            <p className="font-serif text-3xl">Your bag is empty.</p>
            <Button variant="outline" onClick={close}>
              Keep browsing
            </Button>
          </div>
        ) : (
          <>
            <div className="mx-7 rounded-xl bg-paper px-4 py-3.5">
              <p className="text-[13px] text-umber">
                {remaining > 0 ? (
                  <>
                    Add <span className="font-medium text-ink tabular-nums">{formatPrice(remaining)}</span> more for free standard shipping
                  </>
                ) : (
                  <span className="text-celadon">You’ve unlocked free standard shipping.</span>
                )}
              </p>
              <div className="mt-2.5 h-[3px] rounded-full bg-line">
                <div className="h-full rounded-full bg-ink transition-all duration-700" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <ul className="mt-2 flex-1 divide-y divide-line overflow-y-auto px-7">
              {cart.items.map((item) => (
                <li key={item.productId} className="flex gap-4 py-5">
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={close}
                    className="block aspect-[4/5] w-[72px] shrink-0 overflow-hidden rounded-md bg-sand"
                  >
                    <ProductImage art={item.art} seed={item.slug} className="size-full" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={close}
                        className="truncate text-[15px] leading-snug font-medium underline-offset-4 hover:underline"
                      >
                        {item.name}
                      </Link>
                      <Price amount={item.price * item.quantity} className="shrink-0 pt-0.5 text-sm" />
                    </div>
                    <div className="flex items-center justify-between">
                      <QuantityStepper
                        size="sm"
                        value={item.quantity}
                        max={Math.min(item.stock, 10)}
                        onChange={(q) => cart.setQuantity(item.productId, q)}
                      />
                      <button
                        onClick={() => cart.remove(item.productId)}
                        className="grid size-8 place-items-center rounded-full text-umber transition hover:bg-oxide/10 hover:text-oxide"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="size-4" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="space-y-4 border-t border-line px-7 pt-6 pb-7">
              <div className="flex items-baseline justify-between">
                <span className="label">Subtotal</span>
                <Price amount={cart.subtotal} className="text-xl" />
              </div>
              <p className="text-[13px] text-umber">Shipping and discount codes are applied at checkout.</p>
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  close();
                  navigate('/checkout');
                }}
              >
                Checkout
              </Button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
