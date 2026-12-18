const UNSPLASH = 'https://images.unsplash.com/';

/** An Unsplash photo resized on their image CDN. Local paths and other URLs pass through unchanged. */
export function photoUrl(src: string, width: number): string {
  if (!src.startsWith(UNSPLASH)) return src;
  const url = new URL(src);
  url.search = new URLSearchParams({ w: String(width), q: '72', auto: 'format', fit: 'max' }).toString();
  return url.toString();
}

/** A srcset of a few widths, so phones download small files and big screens get sharp ones. */
export function photoSrcSet(src: string, widths: number[]): string | undefined {
  if (!src.startsWith(UNSPLASH)) return undefined;
  return widths.map((w) => `${photoUrl(src, w)} ${w}w`).join(', ');
}
