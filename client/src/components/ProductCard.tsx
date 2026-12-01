import type { Product } from '@shared/types';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../lib/useCart';
import { ProductArt } from './ProductArt';
import { Price, StockNote } from './ui';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const cart = useCart();
  const soldOut = product.stock === 0;
  const onSale = product.compareAt != null && product.compareAt > product.price;

  return (
    <article className="group animate-rise relative" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
      <Link to={`/product/${product.slug}`} className="block overflow-hidden rounded-2xl">
        <ProductArt
          art={product.art}
          seed={product.slug}
          className="aspect-[4/5] w-full transition duration-700 group-hover:scale-[1.04]"
        />
      </Link>
      {onSale && <span className="label absolute start-3 top-3 rounded-full bg-kiln px-2.5 py-1 !text-night">Sale</span>}
      <button
        disabled={soldOut}
        onClick={() => cart.add(product)}
        aria-label={`Add ${product.name} to cart`}
        className="absolute end-3 top-3 grid size-10 translate-y-1 place-items-center rounded-full bg-bone text-night opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100 hover:bg-kiln focus-visible:opacity-100 disabled:hidden"
      >
        <Plus className="size-4" />
      </button>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/product/${product.slug}`} className="block truncate text-[15px] hover:text-kiln">
            {product.name}
          </Link>
          <StockNote stock={product.stock} />
        </div>
        <Price amount={product.price} compareAt={product.compareAt} className="shrink-0 text-sm" />
      </div>
    </article>
  );
}
