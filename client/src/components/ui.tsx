import { formatPrice } from '@shared/pricing';
import { Loader2, Minus, Plus } from 'lucide-react';
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cx, fieldClass } from '../lib/cx';
import { errorMessage } from '../lib/errors';

type Variant = 'primary' | 'outline' | 'ghost';

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[0.01em] transition duration-300 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' && 'h-9 px-4 text-sm',
        size === 'md' && 'h-11 px-6 text-[15px]',
        size === 'lg' && 'h-14 px-8 text-[15px]',
        variant === 'primary' && 'bg-ink text-paper hover:bg-cobalt',
        variant === 'outline' && 'border border-ink/20 text-ink hover:border-ink',
        variant === 'ghost' && 'text-umber hover:bg-sand hover:text-ink',
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Field({
  label,
  error,
  hint,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return (
    <div className={cx('space-y-2', className)}>
      <label htmlFor={id} className="label block">
        {label}
      </label>
      <input id={id} aria-invalid={!!error || undefined} className={fieldClass} {...rest} />
      {error ? <p className="text-sm text-oxide">{error}</p> : hint && <p className="text-xs text-umber">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="label block">
        {label}
      </label>
      <select id={id} className={fieldClass} {...rest}>
        {children}
      </select>
    </div>
  );
}

export function Price({ amount, compareAt, className }: { amount: number; compareAt?: number | null; className?: string }) {
  return (
    <span className={cx('whitespace-nowrap tabular-nums', className)}>
      {formatPrice(amount)}
      {compareAt != null && compareAt > amount && (
        <s className="ms-2 text-[0.85em] text-umber/70 decoration-umber/50">{formatPrice(compareAt)}</s>
      )}
    </span>
  );
}

/** Stock status. `quiet` hides the everyday "In stock" state, for dense grids. */
export function StockNote({ stock, quiet }: { stock: number; quiet?: boolean }) {
  if (stock === 0) return <span className="label !text-oxide">Sold out</span>;
  if (stock <= 5) return <span className="label !text-ochre">Only {stock} left</span>;
  return quiet ? null : <span className="label !text-celadon">In stock</span>;
}

export function QuantityStepper({
  value,
  max,
  onChange,
  size = 'md',
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
  size?: 'sm' | 'md';
}) {
  const btn = cx(
    'grid place-items-center rounded-full text-umber transition hover:text-ink disabled:opacity-30',
    size === 'sm' ? 'size-8' : 'size-12',
  );
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-shell">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <Minus className="size-3.5" />
      </button>
      <span className={cx('text-center tabular-nums', size === 'sm' ? 'w-6 text-sm' : 'w-8')} aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-3 text-umber" role="status">
      <Loader2 className="size-5 animate-spin text-cobalt" /> {label}…
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-oxide/25 bg-oxide/5 px-4 py-3 text-sm text-oxide">
      <span>{errorMessage(error)}</span>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line px-6 py-20 text-center">
      <p className="font-serif text-3xl">{title}</p>
      {children}
    </div>
  );
}
