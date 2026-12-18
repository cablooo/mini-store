import type { Product } from '@shared/types';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../lib/useCart';
import { ProductImage } from './ProductImage';
import { Price } from './ui';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const cart = useCart();
  const soldOut = product.stock === 0;
  const onSale = product.compareAt != null && product.compareAt > product.price;

  return (
    <article className="group animate-rise" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <div className="relative">
        <Link to={`/product/${product.slug}`} className="block aspect-[4/5] overflow-hidden rounded-lg bg-sand" tabIndex={-1} aria-hidden>
          <ProductImage
            art={product.art}
            seed={product.slug}
            className={`size-full transition duration-700 ease-out group-hover:scale-[1.03] ${soldOut ? 'opacity-60' : ''}`}
          />
        </Link>
        {soldOut ? (
          <span className="absolute start-3 top-3 rounded-full bg-shell px-2.5 py-1 text-[12px] font-medium">Sold out</span>
        ) : (
          onSale && <span className="absolute start-3 top-3 rounded-full bg-shell px-2.5 py-1 text-[12px] font-medium text-oxide">Sale</span>
        )}
        {!soldOut && (
          <button
            onClick={() => cart.add(product)}
            aria-label={`Add ${product.name} to bag`}
            className="absolute inset-x-3 bottom-3 inline-flex h-10 translate-y-1 items-center justify-center gap-1.5 rounded-full bg-shell text-[13px] font-medium text-ink opacity-0 shadow-sm transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-ink hover:text-paper focus-visible:translate-y-0 focus-visible:opacity-100"
          >
            <Plus className="size-3.5" /> Add to bag
          </button>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 text-[15px]">
        <Link to={`/product/${product.slug}`} className="leading-snug font-medium underline-offset-4 hover:underline">
          {product.name}
        </Link>
        <Price amount={product.price} compareAt={product.compareAt} className="shrink-0 text-umber" />
      </div>
      {!soldOut && product.stock <= 5 && <p className="mt-1 text-[13px] text-ochre">Only {product.stock} left</p>}
    </article>
  );
}
