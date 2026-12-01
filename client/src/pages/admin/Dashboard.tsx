import { formatPrice } from '@shared/pricing';
import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api';
import { ErrorNote, Spinner } from '../../components/ui';
import { useAdminData } from './useAdminData';

const KILN = '#ff6a3d';

export default function Dashboard() {
  const stats = useAdminData(() => api.admin.stats(), []);
  if (stats.loading) return <Spinner />;
  if (stats.error || !stats.data) return <ErrorNote error={stats.error} onRetry={stats.reload} />;
  const s = stats.data;

  const tiles = [
    { label: 'Revenue', value: formatPrice(s.revenue) },
    { label: 'Orders', value: String(s.orderCount) },
    { label: 'Average order', value: formatPrice(s.averageOrder) },
    { label: 'Units sold', value: String(s.unitsSold) },
  ];
  const chart = s.revenueByDay.map((d) => ({
    ...d,
    label: new Date(`${d.date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  }));
  const maxTop = Math.max(1, ...s.topProducts.map((p) => p.revenue));

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-5xl">Overview</h1>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((t, i) => (
          <div key={t.label} className="animate-rise rounded-2xl border border-line bg-surface p-5" style={{ animationDelay: `${i * 50}ms` }}>
            <p className="label">{t.label}</p>
            <p className="mt-3 font-mono text-xl whitespace-nowrap tabular-nums sm:text-2xl">{t.value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-surface p-6">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-medium">Revenue, last 14 days</h2>
          <p className="label">Excludes cancelled orders</p>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#3a312b" strokeDasharray="2 4" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#a89a8b', fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: '#a89a8b', fontSize: 11 }} />
              <Tooltip
                cursor={{ fill: 'rgba(255,106,61,.08)' }}
                contentStyle={{ background: '#27211d', border: '1px solid #3a312b', borderRadius: 12, color: '#f2ebdf' }}
                labelStyle={{ color: '#a89a8b' }}
                formatter={(v) => [formatPrice(Number(v)), 'Revenue']}
              />
              <Bar dataKey="revenue" fill={KILN} radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-5 font-medium">Top products by revenue</h2>
          <ul className="space-y-4">
            {s.topProducts.map((p) => (
              <li key={p.productId} title={`${p.name}: ${formatPrice(p.revenue)} from ${p.units} units`}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{p.name}</span>
                  <span className="font-mono text-dust tabular-nums">
                    {formatPrice(p.revenue)} · {p.units}u
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-raised">
                  <div className="h-1.5 rounded-full bg-kiln" style={{ width: `${(p.revenue / maxTop) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-5 flex items-center gap-2 font-medium">
            <AlertTriangle className="size-4 text-butter" /> Low stock
          </h2>
          {s.lowStock.length === 0 ? (
            <p className="text-dust">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-line">
              {s.lowStock.map((p) => (
                <li key={p.productId} className="flex items-center justify-between py-3 text-sm">
                  <span>{p.name}</span>
                  <span className={p.stock === 0 ? 'label !text-danger' : 'label !text-butter'}>
                    {p.stock === 0 ? 'Sold out' : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/products" className="mt-4 inline-block text-sm text-kiln hover:underline">
            Manage stock →
          </Link>
        </section>
      </div>
    </div>
  );
}
