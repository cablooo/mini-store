import type { ProductArt as Art, Shape } from '@shared/types';
import { useId, type ReactNode } from 'react';

const INK = '#1f1813';

/** Lightens (amount > 0) or darkens (amount < 0) a #rrggbb colour. */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = mix(n >> 16);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** #rrggbb → [hue in degrees, saturation 0–1, lightness 0–1] */
function toHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(1)}, ${(s * 100).toFixed(1)}%, ${(l * 100).toFixed(1)}%)`;

/**
 * A light studio backdrop in the product's tint. Pale glazes get a deeper wall so
 * a cream vase still stands out; darker glazes sit on near-paper tones.
 */
function backdrop(art: Art) {
  const [h, s] = toHsl(art.tint);
  const glazeLightness = toHsl(art.glaze)[2];
  const sat = Math.min(0.38, Math.max(0.12, s * 0.9 + 0.08));
  const l = glazeLightness > 0.68 ? 0.75 : 0.865;
  return {
    wallTop: hsl(h, sat * 0.85, l + 0.04),
    wall: hsl(h, sat, l),
    table: hsl(h, sat, l - 0.075),
    tableFront: hsl(h, sat * 0.95, l - 0.035),
  };
}

/** Deterministic pseudo-random numbers from a string seed, so art is stable between renders. */
function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ShapeDef {
  /** Main body; also used as the clip path for glaze patterns. */
  body: string;
  /** Vertical extent of the body, used to place patterns. */
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** Where the table meets the wall. Defaults to just behind the foot. */
  horizon?: number;
  /** Drawn behind the body (handles, spouts, foliage). */
  behind?: (glaze: string, accent: string) => ReactNode;
  /** Drawn on top of the body (rims, lids). */
  front?: (glaze: string, accent: string) => ReactNode;
}

const handle = (d: string, color: string) => (
  <path d={d} fill="none" stroke={color} strokeWidth={11} strokeLinecap="round" />
);

const SHAPES: Record<Shape, ShapeDef> = {
  mug: {
    body: 'M58 72 H132 V138 Q132 162 108 162 H82 Q58 162 58 138 Z',
    top: 72, bottom: 162, left: 58, right: 132,
    behind: (g) => handle('M130 90 C162 90 162 134 130 134', shade(g, -0.16)),
    front: (g) => <ellipse cx={95} cy={72} rx={37} ry={7} fill={shade(g, -0.45)} />,
  },
  tumbler: {
    body: 'M66 66 H134 L127 156 Q126 164 118 164 H82 Q74 164 73 156 Z',
    top: 66, bottom: 164, left: 66, right: 134,
    front: (g) => <ellipse cx={100} cy={66} rx={34} ry={6} fill={shade(g, -0.45)} />,
  },
  bowl: {
    body: 'M36 98 H164 Q162 150 112 160 H88 Q38 150 36 98 Z',
    top: 98, bottom: 160, left: 36, right: 164,
    front: (g) => (
      <>
        <ellipse cx={100} cy={98} rx={64} ry={13} fill={shade(g, -0.4)} />
        <ellipse cx={100} cy={100} rx={56} ry={9} fill={shade(g, -0.22)} />
      </>
    ),
  },
  plate: {
    body: 'M22 112 A78 28 0 1 0 178 112 A78 28 0 1 0 22 112 Z',
    top: 84, bottom: 140, left: 22, right: 178,
    horizon: 64,
    behind: (g) => <ellipse cx={100} cy={119} rx={78} ry={28} fill={shade(g, -0.38)} />,
    front: (g) => <ellipse cx={100} cy={114} rx={50} ry={16} fill={shade(g, -0.12)} opacity={0.7} />,
  },
  vase: {
    body: 'M88 38 H112 V52 Q112 64 124 78 Q146 102 146 128 Q146 164 100 164 Q54 164 54 128 Q54 102 76 78 Q88 64 88 52 Z',
    top: 38, bottom: 164, left: 54, right: 146,
    front: (g) => <ellipse cx={100} cy={38} rx={12} ry={3.5} fill={shade(g, -0.5)} />,
  },
  teapot: {
    body: 'M52 122 Q52 82 100 82 Q148 82 148 122 Q148 162 100 162 Q52 162 52 122 Z',
    top: 82, bottom: 162, left: 52, right: 148,
    behind: (g) => (
      <>
        <path d="M142 116 Q163 112 168 88 L176 91 Q173 126 146 138 Z" fill={shade(g, -0.1)} />
        {handle('M58 100 C24 100 24 146 60 146', shade(g, -0.16))}
      </>
    ),
    front: (g, a) => (
      <>
        <path d="M70 86 Q100 66 130 86 Z" fill={shade(g, 0.08)} />
        <circle cx={100} cy={70} r={6} fill={a} />
      </>
    ),
  },
  pitcher: {
    body: 'M70 56 H126 L142 46 L139 60 Q130 70 130 84 Q140 104 140 128 Q140 164 100 164 Q60 164 60 128 Q60 104 70 84 Q70 70 70 56 Z',
    top: 50, bottom: 164, left: 60, right: 140,
    behind: (g) => handle('M68 80 C34 84 36 134 64 134', shade(g, -0.16)),
    front: (g) => <ellipse cx={98} cy={56} rx={28} ry={5} fill={shade(g, -0.45)} />,
  },
  planter: {
    body: 'M48 88 H152 V102 H146 L136 160 Q135 166 128 166 H72 Q65 166 64 160 L54 102 H48 Z',
    top: 88, bottom: 166, left: 48, right: 152,
    behind: () => (
      <g fill="#5f8a5a">
        <path d="M100 92 Q78 52 94 22 Q114 54 100 92Z" />
        <path d="M100 92 Q66 70 52 44 Q88 46 100 92Z" fill="#6f9d68" />
        <path d="M100 92 Q132 66 150 46 Q114 48 100 92Z" fill="#4c7449" />
        <path d="M100 92 Q120 60 128 30 Q100 50 100 92Z" fill="#7fae74" />
      </g>
    ),
    front: () => <ellipse cx={100} cy={89} rx={48} ry={4} fill="#3b2a20" />,
  },
};

function Pattern({ art, def, seed }: { art: Art; def: ShapeDef; seed: string }) {
  const rand = seeded(seed);
  const h = def.bottom - def.top;
  const { accent } = art;

  switch (art.pattern) {
    case 'drip': {
      const y = def.top + h * 0.34;
      let d = `M0 0 H200 V${y}`;
      for (let x = 200; x > 0; x -= 20) {
        const drip = rand() < 0.35 ? 10 + rand() * h * 0.3 : 0;
        if (drip) {
          d += ` L${x - 6} ${y} L${x - 6} ${y + drip} Q${x - 10} ${y + drip + 7} ${x - 14} ${y + drip} L${x - 14} ${y}`;
        }
        d += ` Q${x - 10} ${y + 4 + rand() * 6} ${x - 20} ${y}`;
      }
      return <path d={`${d} Z`} fill={accent} />;
    }
    case 'speckle':
      return (
        <g fill={accent} opacity={0.75}>
          {Array.from({ length: 70 }, (_, i) => (
            <circle
              key={i}
              cx={def.left + rand() * (def.right - def.left)}
              cy={def.top + rand() * h}
              r={0.6 + rand() * 1.8}
            />
          ))}
        </g>
      );
    case 'stripe':
      return (
        <g fill={accent}>
          {Array.from({ length: Math.ceil(h / 18) }, (_, i) => (
            <rect key={i} x={0} y={def.top + 12 + i * 18} width={200} height={i % 2 ? 3 : 6} />
          ))}
        </g>
      );
    case 'dip': {
      const y = def.top + h * 0.6;
      return <path d={`M0 ${y + rand() * 6} L200 ${y - rand() * 6} V200 H0 Z`} fill={accent} />;
    }
    default:
      return null;
  }
}

/** Faint iron flecks in the clay body, so even plain glazes look hand-made. */
function ClayFlecks({ def, seed }: { def: ShapeDef; seed: string }) {
  const rand = seeded(`${seed}·clay`);
  return (
    <g fill={INK} opacity={0.14}>
      {Array.from({ length: 34 }, (_, i) => (
        <circle
          key={i}
          cx={def.left + rand() * (def.right - def.left)}
          cy={def.top + rand() * (def.bottom - def.top)}
          r={0.3 + rand() * 0.7}
        />
      ))}
    </g>
  );
}

/** Generated "studio photo" of a ceramic piece — every product image is drawn from its art parameters. */
export function ProductArt({ art, seed, className }: { art: Art; seed: string; className?: string }) {
  const id = useId().replace(/:/g, '');
  const def = SHAPES[art.shape] ?? SHAPES.mug;
  const w = def.right - def.left;
  const h = def.bottom - def.top;
  const horizon = def.horizon ?? def.bottom - 26;
  const bg = backdrop(art);

  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-hidden>
      <defs>
        <linearGradient id={`wall${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg.wallTop} />
          <stop offset="1" stopColor={bg.wall} />
        </linearGradient>
        <linearGradient id={`table${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg.table} />
          <stop offset="1" stopColor={bg.tableFront} />
        </linearGradient>
        <radialGradient id={`glow${id}`} cx="0.4" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {/* Light from the upper left: a soft highlight band, then the body turns into shadow. */}
        <linearGradient id={`shade${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="0.17" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="0.36" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0.04" />
          <stop offset="0.88" stopColor="#000" stopOpacity="0.2" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`foot${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.14" />
        </linearGradient>
        <clipPath id={`clip${id}`}>
          <path d={def.body} />
        </clipPath>
        <filter id={`soft${id}`} x="-50%" y="-300%" width="200%" height="700%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id={`cast${id}`} x="-50%" y="-300%" width="200%" height="700%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* Backdrop: wall, window glow and the table edge */}
      <rect width="200" height="200" fill={`url(#wall${id})`} />
      <rect width="200" height="200" fill={`url(#glow${id})`} />
      <rect y={horizon} width="200" height={200 - horizon} fill={`url(#table${id})`} />
      <rect y={horizon} width="200" height="0.7" fill="#fff" opacity={0.4} />

      {/* Cast shadow falling to the right, plus a tight contact shadow */}
      <ellipse cx={100 + w * 0.24} cy={def.bottom + 1} rx={w * 0.62} ry={7} fill={INK} opacity={0.14} filter={`url(#cast${id})`} />
      <ellipse cx={100} cy={def.bottom - 0.5} rx={w * 0.45} ry={4} fill={INK} opacity={0.36} filter={`url(#soft${id})`} />

      {def.behind?.(art.glaze, art.accent)}
      <path d={def.body} fill={art.glaze} />
      <g clipPath={`url(#clip${id})`}>
        <Pattern art={art} def={def} seed={seed} />
        {art.pattern !== 'speckle' && <ClayFlecks def={def} seed={seed} />}
        <rect x={def.left} y={def.top - 12} width={w} height={h + 24} fill={`url(#shade${id})`} />
        <rect x={def.left} y={def.top} width={w} height={h} fill={`url(#foot${id})`} />
        <ellipse cx={def.left + w * 0.2} cy={def.top + h * 0.5} rx={w * 0.05} ry={h * 0.32} fill="#fff" opacity={0.2} />
      </g>
      {def.front?.(art.glaze, art.accent)}
    </svg>
  );
}
