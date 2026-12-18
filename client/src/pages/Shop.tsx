import { CATEGORIES, type CategoryId, type ProductQuery } from '@shared/types';
import { ArrowRight, Check, ChevronDown, Search } from 'lucide-react';
import { useDeferredValue, useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Button, Empty, ErrorNote } from '../components/ui';
import { cx, fieldClass } from '../lib/cx';
import { photoSrcSet, photoUrl } from '../lib/photo';
import { useAsync } from '../lib/useAsync';

const SORTS: { id: NonNullable<ProductQuery['sort']>; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
];

/** Categories shown as photo tiles, each with the piece that represents it. */
const TILES: { id: CategoryId; slug: string }[] = [
  { id: 'mugs', slug: 'ember-mug' },
  { id: 'bowls', slug: 'cloud-bowl' },
  { id: 'plates', slug: 'dune-dinner-plate' },
  { id: 'vases', slug: 'shore-vase' },
];

/** Free-licence photos from Unsplash (unsplash.com/license), loaded from their image CDN. */
const HERO_PHOTO = 'https://images.unsplash.com/photo-1784652587169-6b3933829d22';
const STUDIO_PHOTO = 'https://images.unsplash.com/photo-1595351298020-038700609878';

/** A page photo that quietly leaves its tinted frame empty if it can't load. */
function Photo({ src, sizes, className }: { src: string; sizes: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={photoUrl(src, 1400)}
      srcSet={photoSrcSet(src, [800, 1400, 2000])}
      sizes={sizes}
      alt=""
      decoding="async"
      onError={() => setFailed(true)}
      className={cx('object-cover', className)}
    />
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (/^\S+@\S+\.\S+$/.test(email.trim())) setDone(true);
  }

  return (
    <section className="mx-auto mt-28 max-w-7xl px-5 lg:px-8">
      <div className="rounded-2xl bg-sand px-6 py-14 text-center sm:px-12">
        <h2 className="font-serif text-3xl font-[400] tracking-[-0.02em] md:text-4xl">Hear about the next batch first</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-umber">One short email when new pieces come out of the kiln. Nothing else.</p>
        {done ? (
          <p className="mt-8 inline-flex items-center gap-2 text-[15px]">
            <Check className="size-4 text-celadon" /> You’re on the list. (This is a demo, so nothing was saved.)
          </p>
        ) : (
          <form onSubmit={submit} className="mx-auto mt-8 flex max-w-md flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="newsletter-email">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={cx(fieldClass, 'h-12 rounded-full px-5')}
            />
            <Button type="submit" className="h-12 shrink-0">
              Subscribe
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = (params.get('category') ?? undefined) as CategoryId | undefined;
  const sort = (params.get('sort') ?? 'featured') as ProductQuery['sort'];
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query);
  const products = useAsync(() => api.products({ category, sort, q }), [category, sort, q]);
  const everything = useAsync(() => api.products({ sort: 'featured' }), []);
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

  const toCatalogue = () => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' });
  const title = category ? CATEGORIES.find((c) => c.id === category)?.name : 'All pieces';

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-7xl lg:px-8 lg:pt-6">
        <div className="relative isolate flex min-h-[540px] items-end overflow-hidden bg-[#8a7b6c] lg:h-[min(76vh,700px)] lg:rounded-2xl">
          <Photo src={HERO_PHOTO} sizes="(min-width: 1280px) 1216px, 100vw" className="absolute inset-0 -z-10 size-full" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/60 via-black/20 to-black/0" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/10 to-black/0" />
          <div className="animate-rise w-full px-6 pt-24 pb-10 text-white sm:px-10 lg:px-14 lg:pb-14">
            <p className="text-[15px] text-white/85">New batch, out of the kiln this week</p>
            <h1 className="mt-3 max-w-2xl font-serif text-[clamp(2.6rem,5.4vw,4.6rem)] leading-[1.02] font-[400] tracking-[-0.03em]">
              Everyday stoneware, made by hand in Riyadh
            </h1>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={toCatalogue} className="h-12 rounded-full bg-white px-7 text-[15px] font-medium text-ink transition hover:bg-paper">
                Shop the collection
              </button>
              <button
                onClick={() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })}
                className="h-12 rounded-full border border-white/60 px-7 text-[15px] font-medium text-white transition hover:bg-white/10"
              >
                About the studio
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-5 pt-20 lg:px-8">
        <div className="flex items-end justify-between gap-6">
          <h2 className="font-serif text-3xl font-[400] tracking-[-0.02em] md:text-4xl">Shop by category</h2>
          <button onClick={toCatalogue} className="shrink-0 text-[15px] underline underline-offset-4 hover:text-umber">
            View all
          </button>
        </div>
        <div className="no-scrollbar -mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
          {TILES.map((t) => {
            const product = everything.data?.find((p) => p.slug === t.slug);
            const name = CATEGORIES.find((c) => c.id === t.id)?.name;
            return (
              <button key={t.id} onClick={() => setParam('category', t.id)} className="group w-[68%] shrink-0 snap-start text-start md:w-auto">
                <div className="aspect-[4/5] overflow-hidden rounded-xl bg-sand">
                  {product && (
                    <ProductImage
                      art={product.art}
                      seed={product.slug}
                      sizes="(min-width: 768px) 25vw, 70vw"
                      className="size-full transition duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <p className="mt-3 inline-flex items-center gap-1.5 text-[16px] font-medium">
                  {name} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Catalogue */}
      <section ref={catalogueRef} className="mx-auto max-w-7xl scroll-mt-20 px-5 pt-24 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="font-serif text-3xl font-[400] tracking-[-0.02em] md:text-4xl">{title}</h2>
            {products.data && <p className="mt-2 text-[15px] text-umber">{products.data.length} pieces</p>}
          </div>
          <div className="flex w-full gap-3 sm:w-auto">
            <label className="relative flex-1 sm:w-64 sm:flex-none">
              <span className="sr-only">Search products</span>
              <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-umber" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className={cx(fieldClass, 'h-11 rounded-full py-0 ps-10')} />
            </label>
            <label className="relative">
              <span className="sr-only">Sort by</span>
              <select
                value={sort}
                onChange={(e) => setParam('sort', e.target.value)}
                className={cx(fieldClass, 'h-11 appearance-none rounded-full py-0 ps-4 pe-10')}
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-umber" />
            </label>
          </div>
        </div>

        <div className="no-scrollbar -mx-5 mt-6 mb-9 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="tablist" aria-label="Categories">
          {[{ id: undefined, name: 'All' }, ...CATEGORIES].map((c) => {
            const selected = category === c.id;
            return (
              <button
                key={c.name}
                role="tab"
                aria-selected={selected}
                onClick={() => setParam('category', c.id)}
                className={cx(
                  'h-10 shrink-0 rounded-full border px-4 text-[14px] whitespace-nowrap transition',
                  selected ? 'border-ink bg-ink text-paper' : 'border-line bg-shell text-ink hover:border-ink/40',
                )}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        {products.error != null && <ErrorNote error={products.error} onRetry={products.reload} />}
        {products.loading ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-sand" />
            ))}
          </div>
        ) : products.data?.length === 0 ? (
          <Empty title="Nothing matches that search.">
            <button className="underline underline-offset-4" onClick={() => (setQuery(''), setParam('category'))}>
              Clear filters
            </button>
          </Empty>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {products.data?.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* Studio */}
      <section id="studio" className="mx-auto mt-28 grid max-w-7xl scroll-mt-20 items-center gap-10 px-5 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-sand lg:aspect-[5/6]">
          <Photo src={STUDIO_PHOTO} sizes="(min-width: 1024px) 50vw, 100vw" className="size-full" />
        </div>
        <div className="max-w-lg">
          <h2 className="font-serif text-4xl leading-[1.05] font-[400] tracking-[-0.025em] md:text-5xl">Made in small batches, in a small studio</h2>
          <p className="mt-6 text-[17px] leading-relaxed text-umber">
            Every piece is thrown on the wheel in our Riyadh studio, dipped in glazes we mix ourselves and fired twice. Colours shift a little from batch
            to batch, so no two pieces come out exactly alike.
          </p>
          <p className="mt-4 text-[17px] leading-relaxed text-umber">
            We fire a new batch every few weeks. When something sells out, it usually comes back — sometimes in a slightly different glaze.
          </p>
          <ul className="mt-8 space-y-3 text-[15px]">
            {['Food-safe, lead-free glazes', 'Microwave and dishwasher friendly', 'Packed in recycled paper, shipped across Saudi Arabia'].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <Check className="size-4 shrink-0 text-celadon" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Newsletter />
    </>
  );
}
