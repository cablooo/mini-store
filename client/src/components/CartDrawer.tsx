import { FREE_SHIPPING_THRESHOLD, formatPrice } from '@shared/pricing';
import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../lib/useCart';
import { ProductArt } from './ProductArt';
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
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button aria-label="Close cart" className="animate-fade absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={close} />
      <aside className="animate-slide-in absolute inset-y-0 end-0 flex w-full max-w-md flex-col border-s border-line bg-surface">
        <header className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-serif text-3xl">
            Your cart <span className="font-mono text-base text-dust">({cart.count})</span>
          </h2>
          <button onClick={close} className="grid size-10 place-items-center rounded-full hover:bg-raised" aria-label="Close cart">
            <X className="size-5" />
          </button>
        </header>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
            <ShoppingBag className="size-10 text-dust" strokeWidth={1.25} />
            <p className="font-serif text-2xl">Nothing in here yet.</p>
            <Button variant="outline" onClick={close}>
              Keep browsing
            </Button>
          </div>
        ) : (
          <>
            <div className="border-b border-line px-6 py-4">
              <p className="text-sm text-dust">
                {remaining > 0 ? (
                  <>
                    Add <span className="font-mono text-bone">{formatPrice(remaining)}</span> more for free standard shipping
                  </>
                ) : (
                  <span className="text-sage">You’ve unlocked free standard shipping.</span>
                )}
              </p>
              <div className="mt-2 h-1 rounded-full bg-raised">
                <div className="h-1 rounded-full bg-kiln transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {cart.items.map((item) => (
                <li key={item.productId} className="flex gap-4 py-5">
                  <Link to={`/product/${item.slug}`} onClick={close} className="shrink-0 overflow-hidden rounded-xl">
                    <ProductArt art={item.art} seed={item.slug} className="size-20" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/product/${item.slug}`} onClick={close} className="truncate hover:text-kiln">
                        {item.name}
                      </Link>
                      <Price amount={item.price * item.quantity} className="shrink-0 text-sm" />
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
                        className="grid size-8 place-items-center rounded-full text-dust hover:bg-raised hover:text-danger"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="space-y-4 border-t border-line px-6 py-6">
              <div className="flex items-baseline justify-between">
                <span className="label">Subtotal</span>
                <Price amount={cart.subtotal} className="text-lg" />
              </div>
              <p className="text-xs text-dust">Shipping and discount codes are applied at checkout.</p>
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
