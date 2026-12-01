import { CATEGORIES } from '@shared/types';
import { RotateCcw, ShoppingBag } from 'lucide-react';
import { Link, NavLink, Outlet, useSearchParams } from 'react-router-dom';
import { resetDemoData } from '../api/demo';
import { cx } from '../lib/cx';
import { useCart } from '../lib/useCart';
import { CartDrawer } from './CartDrawer';

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('font-serif leading-none tracking-tight', className)}>
      Kiln<span className="text-kiln">.</span>
    </span>
  );
}

function DemoBanner() {
  if (!__DEMO__) return null;
  return (
    <div className="border-b border-line bg-raised text-xs text-dust">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2">
        <span>
          <span className="me-2 inline-block size-1.5 rounded-full bg-kiln align-middle" />
          Live demo — orders and edits are saved in your browser. Try promo code <b className="font-mono text-bone">WELCOME10</b>.
        </span>
        <button onClick={resetDemoData} className="inline-flex items-center gap-1 hover:text-bone">
          <RotateCcw className="size-3" /> Reset demo
        </button>
      </div>
    </div>
  );
}

export function Layout() {
  const cart = useCart();
  const [params] = useSearchParams();
  const active = params.get('category');

  return (
    <div className="grain flex min-h-dvh flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-40 border-b border-line/80 bg-night/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 lg:px-8">
          <Link to="/" aria-label="Kiln home">
            <Wordmark className="text-4xl" />
          </Link>
          <nav className="hidden flex-1 items-center gap-1 lg:flex">
            {CATEGORIES.map((c) => (
              <Link
                key={c.id}
                to={`/?category=${c.id}`}
                className={cx(
                  'rounded-full px-3 py-1.5 text-sm transition',
                  active === c.id ? 'bg-raised text-bone' : 'text-dust hover:text-bone',
                )}
              >
                {c.name}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <NavLink to="/admin" className="hidden rounded-full px-3 py-1.5 text-sm text-dust hover:text-bone sm:block">
              Studio admin
            </NavLink>
            <button
              onClick={cart.open}
              className="relative inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm transition hover:border-bone"
              aria-label={`Open cart, ${cart.count} items`}
            >
              <ShoppingBag className="size-4" />
              <span className="font-mono tabular-nums">{cart.count}</span>
              {cart.count > 0 && <span className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full bg-kiln" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-28 border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
          <div>
            <Wordmark className="text-6xl" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-dust">
              Small-batch stoneware, thrown and glazed in our Riyadh studio. Every piece is food-safe and made to be used daily.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="label mb-3">Shop</p>
            {CATEGORIES.slice(0, 4).map((c) => (
              <Link key={c.id} to={`/?category=${c.id}`} className="block text-dust hover:text-bone">
                {c.name}
              </Link>
            ))}
          </div>
          <div className="space-y-2 text-sm text-dust">
            <p className="label mb-3">Studio</p>
            <p>Free standard shipping over SAR 250</p>
            <p>30-day returns on unused pieces</p>
            <p>Kiln is a fictional store built as a portfolio project.</p>
          </div>
        </div>
      </footer>
      <CartDrawer />
    </div>
  );
}
