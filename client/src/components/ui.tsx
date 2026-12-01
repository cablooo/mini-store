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
        'inline-flex items-center justify-center gap-2 rounded-full font-medium transition duration-200 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' && 'h-9 px-4 text-sm',
        size === 'md' && 'h-11 px-6 text-[15px]',
        size === 'lg' && 'h-14 px-8 text-base',
        variant === 'primary' && 'bg-kiln text-night hover:bg-butter',
        variant === 'outline' && 'border border-line text-bone hover:border-bone',
        variant === 'ghost' && 'text-dust hover:bg-raised hover:text-bone',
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
    <div className={cx('space-y-1.5', className)}>
      <label htmlFor={id} className="label block">
        {label}
      </label>
      <input id={id} aria-invalid={!!error || undefined} className={fieldClass} {...rest} />
      {error ? <p className="text-sm text-danger">{error}</p> : hint && <p className="text-xs text-dust">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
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
    <span className={cx('font-mono tabular-nums', className)}>
      {formatPrice(amount)}
      {compareAt != null && compareAt > amount && (
        <s className="ms-2 text-[0.85em] text-dust/70 decoration-dust/60">{formatPrice(compareAt)}</s>
      )}
    </span>
  );
}

export function StockNote({ stock }: { stock: number }) {
  if (stock === 0) return <span className="label !text-danger">Sold out</span>;
  if (stock <= 5) return <span className="label !text-butter">Only {stock} left</span>;
  return <span className="label !text-sage">In stock</span>;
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
    'grid place-items-center text-dust transition hover:text-bone disabled:opacity-30',
    size === 'sm' ? 'size-8' : 'size-11',
  );
  return (
    <div className="inline-flex items-center rounded-full border border-line">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <Minus className="size-3.5" />
      </button>
      <span className={cx('text-center font-mono tabular-nums', size === 'sm' ? 'w-6 text-sm' : 'w-8')} aria-live="polite">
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
    <div className="flex min-h-[40vh] items-center justify-center gap-3 text-dust" role="status">
      <Loader2 className="size-5 animate-spin text-kiln" /> {label}…
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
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
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line px-6 py-16 text-center">
      <p className="font-serif text-3xl text-bone">{title}</p>
      {children}
    </div>
  );
}
