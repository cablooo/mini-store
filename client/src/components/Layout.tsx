import { CATEGORIES } from '@shared/types';
import { ArrowUpRight, RotateCcw, ShoppingBag } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { resetDemoData } from '../api/demo';
import { cx } from '../lib/cx';
import { useCart } from '../lib/useCart';
import { CartDrawer } from './CartDrawer';

export function Wordmark({ className }: { className?: string }) {
  return <span className={cx('font-serif leading-none font-[500] tracking-[-0.03em]', className)}>Kiln</span>;
}

function AnnouncementBar() {
  return (
    <div className="bg-ink text-[13px] text-paper">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-6 px-4 py-2.5 lg:px-8">
        <p className="text-center">
          Free shipping over SAR 250<span className="max-sm:hidden"> · 10% off your first order with code</span>
          <span className="sm:hidden"> · Code</span> <b className="font-semibold">WELCOME10</b>
        </p>
        {__DEMO__ && (
          <button
            onClick={resetDemoData}
            className="hidden shrink-0 items-center gap-1.5 text-paper/70 transition hover:text-paper md:inline-flex"
            title="Orders and edits in this demo are saved in your browser"
          >
            <RotateCcw className="size-3" /> Reset demo
          </button>
        )}
      </div>
    </div>
  );
}

export function Layout() {
  const cart = useCart();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const active = pathname === '/' ? params.get('category') : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <AnnouncementBar />
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-10 px-5 lg:px-8">
          <Link to="/" aria-label="Kiln home">
            <Wordmark className="text-[1.85rem]" />
          </Link>
          <nav className="hidden items-center gap-6 text-[14px] xl:flex" aria-label="Categories">
            <Link to="/" className={cx('transition', !active && pathname === '/' ? 'text-ink' : 'text-umber hover:text-ink')}>
              Shop all
            </Link>
            {CATEGORIES.map((c) => (
              <Link key={c.id} to={`/?category=${c.id}`} className={cx('transition', active === c.id ? 'text-ink' : 'text-umber hover:text-ink')}>
                {c.name}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <NavLink
              to="/admin"
              className={({ isActive }) => cx('hidden px-2 text-[14px] transition sm:block', isActive ? 'text-ink' : 'text-umber hover:text-ink')}
            >
              Studio admin
            </NavLink>
            <button
              onClick={cart.open}
              className="relative grid size-10 place-items-center rounded-full transition hover:bg-sand"
              aria-label={`Open bag, ${cart.count} items`}
            >
              <ShoppingBag className="size-[21px]" strokeWidth={1.6} />
              {cart.count > 0 && (
                <span className="absolute -end-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-semibold text-paper tabular-nums">
                  {cart.count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-28 border-t border-line bg-shell">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
          <div>
            <Wordmark className="text-3xl" />
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-umber">Handmade stoneware from a small studio in Riyadh, fired in batches every few weeks.</p>
          </div>
          <div className="text-[15px]">
            <p className="font-medium">Shop</p>
            <ul className="mt-4 space-y-2.5">
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link to={`/?category=${c.id}`} className="text-umber transition hover:text-ink">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-[15px]">
            <p className="font-medium">Good to know</p>
            <ul className="mt-4 space-y-2.5 text-umber">
              <li>Free shipping over SAR 250</li>
              <li>30-day returns on unused pieces</li>
              <li>Food-safe, dishwasher-friendly glazes</li>
              <li>Packed in recycled paper</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-[13px] text-umber lg:px-8">
            <p>
              Kiln is a fictional store, built as a portfolio project. Photos from{' '}
              <a href="https://unsplash.com" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
                Unsplash
              </a>
              .
            </p>
            <a href="https://cablooo.github.io/cablo/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition hover:text-ink">
              Designed &amp; built by Yousef Bafayad <ArrowUpRight className="size-3.5" />
            </a>
          </div>
        </div>
      </footer>
      <CartDrawer />
    </div>
  );
}
