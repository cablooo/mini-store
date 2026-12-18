import { CATEGORIES, type Product } from '@shared/types';
import { ArrowLeft, Check, Package, RotateCcw, Truck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Button, ErrorNote, Price, QuantityStepper, Spinner, StockNote } from '../components/ui';
import { useAsync } from '../lib/useAsync';
import { useCart } from '../lib/useCart';

export default function ProductPage() {
  const { slug = '' } = useParams();
  const product = useAsync(() => api.product(slug), [slug]);

  if (product.loading) return <Spinner />;
  if (product.error || !product.data) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20">
        <ErrorNote error={product.error} />
        <Link to="/" className="mt-6 inline-flex items-center gap-2 text-umber hover:text-ink">
          <ArrowLeft className="size-4" /> Back to shop
        </Link>
      </div>
    );
  }
  return <ProductView key={product.data.id} product={product.data} />;
}

function ProductView({ product }: { product: Product }) {
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const inCart = cart.items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const available = Math.max(0, Math.min(product.stock, 10) - inCart);
  const category = CATEGORIES.find((c) => c.id === product.category);
  const related = useAsync(() => api.products({ category: product.category }), [product.category]);

  function addToCart() {
    cart.add(product, quantity);
    setAdded(true);
    setQuantity(1);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pt-6 lg:px-8">
      <nav className="flex items-center gap-2 text-[13px] text-umber" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">
          Shop
        </Link>
        <span>/</span>
        <Link to={`/?category=${product.category}`} className="hover:text-ink">
          {category?.name}
        </Link>
        <span>/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="animate-rise aspect-[4/5] overflow-hidden rounded-2xl bg-sand lg:sticky lg:top-24 lg:self-start">
          <ProductImage art={product.art} seed={product.slug} alt={product.name} sizes="(min-width: 1024px) 50vw, 100vw" className="size-full" />
        </div>

        <div className="lg:pt-6">
          <p className="text-[14px] text-umber">{category?.name}</p>
          <h1 className="mt-2 font-serif text-4xl leading-[1.05] font-[400] tracking-[-0.025em] md:text-5xl">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Price amount={product.price} compareAt={product.compareAt} className="text-xl" />
            <StockNote stock={product.stock} />
          </div>
          <p className="mt-6 text-[17px] leading-relaxed text-umber">{product.description}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {product.stock > 0 && available > 0 && (
              <QuantityStepper value={Math.min(quantity, available)} max={available} onChange={setQuantity} />
            )}
            <Button size="lg" className="min-w-52 flex-1" disabled={product.stock === 0 || available === 0} onClick={addToCart}>
              {product.stock === 0 ? (
                'Sold out'
              ) : available === 0 ? (
                'Max quantity in your bag'
              ) : added ? (
                <>
                  <Check className="size-4" /> Added to bag
                </>
              ) : (
                'Add to bag'
              )}
            </Button>
          </div>
          {inCart > 0 && <p className="mt-3 text-sm text-umber">{inCart} already in your bag.</p>}

          <div className="mt-10">
            <h2 className="text-[15px] font-medium">Details</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {product.details.map((d) => (
                <li key={d} className="py-3 text-[15px] text-umber">
                  {d}
                </li>
              ))}
            </ul>
          </div>

          <ul className="mt-8 space-y-3 text-[14px]">
            {[
              { icon: Truck, text: 'Ships in 2 days. Free over SAR 250.' },
              { icon: Package, text: 'Wrapped in recycled paper.' },
              { icon: RotateCcw, text: '30-day returns on unused pieces.' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-umber">
                <Icon className="size-4 shrink-0 text-ink" strokeWidth={1.6} /> {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {related.data && related.data.length > 1 && (
        <section className="mt-28">
          <div className="mb-8 flex items-end justify-between gap-6">
            <h2 className="font-serif text-3xl font-[400] tracking-[-0.02em] md:text-4xl">You might also like</h2>
            <Link to={`/?category=${product.category}`} className="shrink-0 text-[15px] underline underline-offset-4 hover:text-umber">
              All {category?.name.toLowerCase()}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 lg:gap-x-6">
            {related.data
              .filter((p) => p.id !== product.id)
              .slice(0, 4)
              .map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
