import type { ProductArt as Art } from '@shared/types';
import { useState } from 'react';
import { cx } from '../lib/cx';
import { photoSrcSet, photoUrl } from '../lib/photo';
import { ProductArt } from './ProductArt';

/** A product's photo, falling back to its generated drawing when it has none or the file fails to load. */
export function ProductImage({
  art,
  seed,
  alt = '',
  sizes = '(min-width: 1024px) 25vw, 50vw',
  className,
}: {
  art: Art;
  seed: string;
  alt?: string;
  sizes?: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (art.photo && art.photo !== failedSrc) {
    return (
      <img
        src={photoUrl(art.photo, 800)}
        srcSet={photoSrcSet(art.photo, [400, 800, 1200])}
        sizes={sizes}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(art.photo ?? null)}
        className={cx('object-cover', className)}
      />
    );
  }
  return <ProductArt art={art} seed={seed} className={className} />;
}
