import { CATEGORIES, type CategoryId, type ProductQuery } from '@shared/types';
import { ArrowDownRight, Search } from 'lucide-react';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ProductArt } from '../components/ProductArt';
import { ProductCard } from '../components/ProductCard';
import { Empty, ErrorNote, Price } from '../components/ui';
import { cx, fieldClass } from '../lib/cx';
import { useAsync } from '../lib/useAsync';

const SORTS: { id: NonNullable<ProductQuery['sort']>; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = (params.get('category') ?? undefined) as CategoryId | undefined;
  const sort = (params.get('sort') ?? 'featured') as ProductQuery['sort'];
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query);
  const products = useAsync(() => api.products({ category, sort, q }), [category, sort, q]);
  const featured = useAsync(() => api.products({ sort: 'featured' }), []);
  const catalogueRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (category) catalogueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [category]);

  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const hero = featured.data?.find((p) => p.slug === 'shore-vase') ?? featured.data?.[0];
  const sideA = featured.data?.find((p) => p.slug === 'ember-mug');
  const sideB = featured.data?.find((p) => p.slug === 'harvest-bowl');

  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 pt-14 pb-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8 lg:pt-20">
        <div className="flex flex-col justify-between gap-10">
          <div>
            <p className="label animate-rise">Autumn firing · Batch 07</p>
            <h1 className="animate-rise mt-5 font-serif text-[clamp(3.2rem,6.6vw,6.4rem)] leading-[0.92] [animation-delay:80ms]">
              Made by hand,
              <br />
              <em className="text-kiln">made to be used.</em>
            </h1>
            <p className="animate-rise mt-7 max-w-md text-lg leading-relaxed text-dust [animation-delay:160ms]">
              Small-batch stoneware for coffee, dinner and everything in between. Fired twice, glazed by hand, never two alike.
            </p>
          </div>
          <div className="animate-rise flex flex-wrap items-center gap-4 [animation-delay:240ms]">
            <button
              onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex h-14 items-center gap-3 rounded-full bg-kiln px-8 font-medium text-night transition hover:bg-butter"
            >
              Shop the collection <ArrowDownRight className="size-5" />
            </button>
            <span className="text-sm text-dust">Free shipping over SAR 250</span>
          </div>
        </div>

        {hero && (
          <div className="animate-rise grid grid-cols-[1.4fr_1fr] gap-4 [animation-delay:120ms]">
            <Link to={`/product/${hero.slug}`} className="group relative row-span-2 overflow-hidden rounded-3xl">
              <ProductArt art={hero.art} seed={hero.slug} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between rounded-2xl bg-night/70 px-4 py-3 backdrop-blur">
                <div>
                  <p className="label">Featured</p>
                  <p className="font-serif text-2xl">{hero.name}</p>
                </div>
                <Price amount={hero.price} className="text-sm" />
              </div>
            </Link>
            {[sideA, sideB].map(
              (p) =>
                p && (
                  <Link key={p.id} to={`/product/${p.slug}`} className="group overflow-hidden rounded-3xl">
                    <ProductArt art={p.art} seed={p.slug} className="aspect-square w-full transition duration-700 group-hover:scale-105" />
                  </Link>
                ),
            )}
          </div>
        )}
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-line py-4" aria-hidden>
        <div className="marquee flex w-max gap-10 font-serif text-3xl whitespace-nowrap text-dust/70">
          {Array.from({ length: 2 }, (_, k) => (
            <div key={k} className="flex gap-10">
              {['Wheel-thrown', 'Food safe', 'Fired at 1240°C', 'Dishwasher friendly', 'Glazed by hand', 'Made in Riyadh'].map((t) => (
                <span key={t} className="flex items-center gap-10">
                  {t} <span className="text-kiln">✺</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Catalogue */}
      <section ref={catalogueRef} className="mx-auto max-w-7xl scroll-mt-20 px-5 pt-16 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-serif text-5xl">
            {category ? CATEGORIES.find((c) => c.id === category)?.name : 'The collection'}
          </h2>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:flex-nowrap">
            <label className="relative flex-1 sm:w-64 sm:flex-none">
              <span className="sr-only">Search products</span>
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-dust" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search mugs, vases…"
                className={cx(fieldClass, 'rounded-full ps-10')}
              />
            </label>
            <label className="sr-only" htmlFor="sort">
              Sort by
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setParam('sort', e.target.value)}
              className="h-[46px] rounded-full border border-line bg-raised px-4 text-[15px] text-bone transition focus:border-kiln focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-10 flex flex-wrap gap-2">
          {[{ id: undefined, name: 'All' }, ...CATEGORIES].map((c) => (
            <button
              key={c.name}
              onClick={() => setParam('category', c.id)}
              className={cx(
                'rounded-full border px-4 py-2 text-sm transition',
                category === c.id ? 'border-bone bg-bone text-night' : 'border-line text-dust hover:border-dust hover:text-bone',
              )}
            >
              {c.name}
            </button>
          ))}
        </div>

        {products.error != null && <ErrorNote error={products.error} onRetry={products.reload} />}
        {products.loading ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-surface" />
            ))}
          </div>
        ) : products.data?.length === 0 ? (
          <Empty title="Nothing matches that search.">
            <button className="text-kiln hover:underline" onClick={() => (setQuery(''), setParam('category'))}>
              Clear filters
            </button>
          </Empty>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {products.data?.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
