import { CATEGORIES, type Product } from '@shared/types';
import { ArrowLeft, Check, Package, RotateCcw, Truck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { ProductArt } from '../components/ProductArt';
import { ProductCard } from '../components/ProductCard';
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
        <Link to="/" className="mt-6 inline-flex items-center gap-2 text-dust hover:text-bone">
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
    <div className="mx-auto max-w-7xl px-5 pt-8 lg:px-8">
      <nav className="mb-8 flex items-center gap-2 text-sm text-dust">
        <Link to="/" className="hover:text-bone">
          Shop
        </Link>
        <span>/</span>
        <Link to={`/?category=${product.category}`} className="hover:text-bone">
          {category?.name}
        </Link>
        <span>/</span>
        <span className="text-bone">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="animate-rise overflow-hidden rounded-3xl lg:sticky lg:top-24 lg:h-fit">
          <ProductArt art={product.art} seed={product.slug} className="aspect-square w-full" />
        </div>

        <div className="animate-rise [animation-delay:100ms]">
          <p className="label">{category?.name}</p>
          <h1 className="mt-3 font-serif text-6xl leading-none">{product.name}</h1>
          <div className="mt-5 flex items-center gap-4">
            <Price amount={product.price} compareAt={product.compareAt} className="text-xl" />
            <StockNote stock={product.stock} />
          </div>
          <p className="mt-8 text-lg leading-relaxed text-dust">{product.description}</p>

          <ul className="mt-8 divide-y divide-line border-y border-line">
            {product.details.map((d) => (
              <li key={d} className="flex items-center gap-3 py-3 text-sm">
                <span className="size-1.5 rounded-full bg-kiln" />
                {d}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {product.stock > 0 && available > 0 && (
              <QuantityStepper value={Math.min(quantity, available)} max={available} onChange={setQuantity} />
            )}
            <Button size="lg" className="min-w-52 flex-1" disabled={product.stock === 0 || available === 0} onClick={addToCart}>
              {product.stock === 0 ? (
                'Sold out'
              ) : available === 0 ? (
                'Max quantity in cart'
              ) : added ? (
                <>
                  <Check className="size-4" /> Added
                </>
              ) : (
                'Add to cart'
              )}
            </Button>
          </div>
          {inCart > 0 && <p className="mt-3 text-sm text-dust">{inCart} already in your cart.</p>}

          <dl className="mt-10 grid gap-5 rounded-2xl bg-surface p-6 text-sm sm:grid-cols-3">
            {[
              { icon: Truck, title: 'Ships in 2 days', body: 'Free over SAR 250' },
              { icon: Package, title: 'Packed safely', body: 'Recycled paper only' },
              { icon: RotateCcw, title: '30-day returns', body: 'On unused pieces' },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title}>
                <Icon className="mb-2 size-5 text-kiln" strokeWidth={1.5} />
                <dt>{title}</dt>
                <dd className="text-dust">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {related.data && related.data.length > 1 && (
        <section className="mt-24">
          <h2 className="mb-8 font-serif text-4xl">More {category?.name.toLowerCase()}</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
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
