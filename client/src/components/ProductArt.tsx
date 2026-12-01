import type { ProductArt as Art, Shape } from '@shared/types';
import { useId, type ReactNode } from 'react';

/** Lightens (amount > 0) or darkens (amount < 0) a #rrggbb colour. */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = mix(n >> 16);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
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
    behind: (g) => handle('M130 90 C162 90 162 134 130 134', shade(g, -0.12)),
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
        <ellipse cx={100} cy={100} rx={56} ry={9} fill={shade(g, -0.25)} />
      </>
    ),
  },
  plate: {
    body: 'M22 112 A78 28 0 1 0 178 112 A78 28 0 1 0 22 112 Z',
    top: 84, bottom: 140, left: 22, right: 178,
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
        <path d="M142 116 Q166 112 172 86 L181 90 Q177 126 146 138 Z" fill={shade(g, -0.1)} />
        {handle('M58 100 C24 100 24 146 60 146', shade(g, -0.12))}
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
    behind: (g) => handle('M68 80 C34 84 36 134 64 134', shade(g, -0.12)),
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

/** Generated illustration of a ceramic piece — every product's "photo" is drawn from its art parameters. */
export function ProductArt({ art, seed, className }: { art: Art; seed: string; className?: string }) {
  const id = useId().replace(/:/g, '');
  const def = SHAPES[art.shape] ?? SHAPES.mug;
  const w = def.right - def.left;

  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-hidden>
      <defs>
        <radialGradient id={`bg${id}`} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor={shade(art.tint, 0.14)} />
          <stop offset="100%" stopColor={art.tint} />
        </radialGradient>
        <clipPath id={`clip${id}`}>
          <path d={def.body} />
        </clipPath>
        <filter id={`blur${id}`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width="200" height="200" fill={`url(#bg${id})`} />
      <ellipse cx={100} cy={def.bottom + 6} rx={w * 0.48} ry={7} fill="#000" opacity={0.45} filter={`url(#blur${id})`} />
      {def.behind?.(art.glaze, art.accent)}
      <path d={def.body} fill={art.glaze} />
      <g clipPath={`url(#clip${id})`}>
        <Pattern art={art} def={def} seed={seed} />
        {/* soft shading + gloss */}
        <rect x={def.left + w * 0.62} y={0} width={w} height={200} fill="#000" opacity={0.14} />
        <ellipse cx={def.left + w * 0.24} cy={def.top + (def.bottom - def.top) * 0.48} rx={w * 0.06} ry={(def.bottom - def.top) * 0.3} fill="#fff" opacity={0.16} />
      </g>
      {def.front?.(art.glaze, art.accent)}
    </svg>
  );
}
