import { slugify } from '@shared/pricing';
import { CATEGORIES, PATTERNS, SHAPES, type Product, type ProductInput } from '@shared/types';
import { Pencil, Plus, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { api } from '../../api';
import { Modal } from '../../components/Modal';
import { ProductImage } from '../../components/ProductImage';
import { Button, ErrorNote, Field, Price, SelectField, Spinner } from '../../components/ui';
import { cx, fieldClass } from '../../lib/cx';
import { errorMessage } from '../../lib/errors';
import { useAdminData } from './useAdminData';

const BLANK: ProductInput = {
  name: '',
  category: 'mugs',
  description: '',
  details: [],
  price: 60,
  compareAt: null,
  stock: 10,
  featured: false,
  active: true,
  art: { shape: 'mug', pattern: 'drip', glaze: '#3f6e8c', accent: '#f1e4cc', tint: '#1d2830' },
};

export default function AdminProducts() {
  const products = useAdminData(() => api.admin.products(), []);
  const [editing, setEditing] = useState<{ id?: number; input: ProductInput } | null>(null);
  const [filter, setFilter] = useState('');

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return (products.data ?? []).filter((p) => !q || p.name.toLowerCase().includes(q));
  }, [products.data, filter]);

  function saved(p: Product) {
    products.mutate((prev = []) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [p, ...prev]));
    setEditing(null);
  }

  if (products.loading) return <Spinner />;
  if (products.error) return <ErrorNote error={products.error} onRetry={products.reload} />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-[400] tracking-[-0.025em]">Products</h1>
        <div className="flex gap-3">
          <label className="relative">
            <span className="sr-only">Filter products</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-umber" />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" className={cx(fieldClass, 'w-48 ps-9')} />
          </label>
          <Button onClick={() => setEditing({ input: BLANK })}>
            <Plus className="size-4" /> New product
          </Button>
        </div>
      </header>

      <div className="overflow-hidden rounded-2xl border border-line bg-shell">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-start">
                {['Product', 'Category', 'Price', 'Stock', 'Status', ''].map((h) => (
                  <th key={h} className="label px-5 py-3 text-start font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id} className={cx('transition hover:bg-sand/50', !p.active && 'opacity-50')}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <ProductImage art={p.art} seed={p.slug} className="size-11 shrink-0 rounded-lg" />
                      <div>
                        <p>{p.name}</p>
                        <p className="font-mono text-xs text-umber">/{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-umber">{CATEGORIES.find((c) => c.id === p.category)?.name}</td>
                  <td className="px-5 py-3">
                    <Price amount={p.price} compareAt={p.compareAt} />
                  </td>
                  <td className="px-5 py-3">
                    <span className={cx('font-mono', p.stock === 0 ? 'text-oxide' : p.stock <= 5 ? 'text-ochre' : '')}>{p.stock}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={cx('label', p.active ? '!text-celadon' : '')}>{p.active ? (p.featured ? 'Live · featured' : 'Live') : 'Archived'}</span>
                  </td>
                  <td className="px-5 py-3 text-end">
                    <button
                      onClick={() => {
                        const { id, createdAt: _c, ...input } = p;
                        setEditing({ id, input });
                      }}
                      className="inline-grid size-9 place-items-center rounded-full text-umber hover:bg-sand hover:text-ink"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Pencil className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && <ProductEditor id={editing.id} initial={editing.input} onClose={() => setEditing(null)} onSaved={saved} />}
    </div>
  );
}

function ProductEditor({
  id,
  initial,
  onClose,
  onSaved,
}: {
  id?: number;
  initial: ProductInput;
  onClose: () => void;
  onSaved: (p: Product) => void;
}) {
  const [form, setForm] = useState<ProductInput>(initial);
  const [detailsText, setDetailsText] = useState(initial.details.join('\n'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setArt = <K extends keyof ProductInput['art']>(key: K, value: ProductInput['art'][K]) =>
    setForm((f) => ({ ...f, art: { ...f.art, [key]: value } }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const input: ProductInput = {
      ...form,
      slug: form.slug || slugify(form.name),
      details: detailsText.split('\n').map((d) => d.trim()).filter(Boolean),
    };
    try {
      onSaved(id ? await api.admin.updateProduct(id, input) : await api.admin.createProduct(input));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={id ? `Edit ${initial.name}` : 'New product'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-8 md:grid-cols-[260px_1fr]">
        {/* Live preview: the photo if there is one, otherwise the generated drawing */}
        <div className="space-y-4">
          <ProductImage art={form.art} seed={form.slug || form.name || 'preview'} className="aspect-[4/5] w-full rounded-2xl" />
          <Field
            label="Photo"
            value={form.art.photo ?? ''}
            placeholder="photos/new-mug.webp or https://…"
            hint="Leave empty to use the drawing below."
            onChange={(e) => setArt('photo', e.target.value.trim() || undefined)}
          />
          <p className="label pt-2">Drawing</p>
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Shape" value={form.art.shape} onChange={(e) => setArt('shape', e.target.value as ProductInput['art']['shape'])}>
              {SHAPES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </SelectField>
            <SelectField label="Pattern" value={form.art.pattern} onChange={(e) => setArt('pattern', e.target.value as ProductInput['art']['pattern'])}>
              {PATTERNS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </SelectField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(['glaze', 'accent', 'tint'] as const).map((k) => (
              <label key={k} className="space-y-1.5">
                <span className="label block capitalize">{k}</span>
                <input
                  type="color"
                  value={form.art[k]}
                  onChange={(e) => setArt(k, e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-line bg-sand p-1"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Field label="Name" required minLength={2} value={form.name} onChange={(e) => set('name', e.target.value)} />
          <Field
            label="URL slug"
            value={form.slug ?? ''}
            placeholder={slugify(form.name) || 'auto-generated'}
            onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
          />
          <SelectField label="Category" value={form.category} onChange={(e) => set('category', e.target.value as ProductInput['category'])}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <Field label="Stock" type="number" min={0} required value={form.stock} onChange={(e) => set('stock', Number(e.target.value))} />
          <Field label="Price (SAR)" type="number" min={0} step="0.01" required value={form.price} onChange={(e) => set('price', Number(e.target.value))} />
          <Field
            label="Compare-at price"
            type="number"
            min={0}
            step="0.01"
            hint="Shown struck through when higher than the price"
            value={form.compareAt ?? ''}
            onChange={(e) => set('compareAt', e.target.value === '' ? null : Number(e.target.value))}
          />
          <label className="space-y-1.5 sm:col-span-2">
            <span className="label block">Description</span>
            <textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} className={fieldClass} />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="label block">Details (one per line)</span>
            <textarea rows={3} value={detailsText} onChange={(e) => setDetailsText(e.target.value)} className={cx(fieldClass, 'font-mono text-sm')} />
          </label>
          <div className="flex flex-wrap gap-6 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} className="size-4 accent-[var(--color-cobalt)]" />
              Live in the shop
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} className="size-4 accent-[var(--color-cobalt)]" />
              Featured
            </label>
          </div>
          {error && <p className="text-sm text-oxide sm:col-span-2">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-line pt-5 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {id ? 'Save changes' : 'Create product'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
