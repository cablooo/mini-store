import { formatPrice } from '@shared/pricing';
import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api';
import { ErrorNote, Spinner } from '../../components/ui';
import { useAdminData } from './useAdminData';

const COBALT = '#2a49a0';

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
      <h1 className="font-serif text-4xl font-[400] tracking-[-0.025em]">Overview</h1>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((t, i) => (
          <div key={t.label} className="animate-rise rounded-2xl border border-line bg-shell p-5" style={{ animationDelay: `${i * 50}ms` }}>
            <p className="label">{t.label}</p>
            <p className="mt-3 font-serif text-2xl font-[400] whitespace-nowrap tabular-nums sm:text-3xl">{t.value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-shell p-6">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-medium">Revenue, last 14 days</h2>
          <p className="label">Excludes cancelled orders</p>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#ddd3c4" strokeDasharray="2 4" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#6d6055', fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: '#6d6055', fontSize: 11 }} />
              <Tooltip
                cursor={{ fill: 'rgba(42,73,160,.06)' }}
                contentStyle={{ background: '#fbf8f2', border: '1px solid #ddd3c4', borderRadius: 12, color: '#1f1813' }}
                labelStyle={{ color: '#6d6055' }}
                formatter={(v) => [formatPrice(Number(v)), 'Revenue']}
              />
              <Bar dataKey="revenue" fill={COBALT} radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-line bg-shell p-6">
          <h2 className="mb-5 font-medium">Top products by revenue</h2>
          <ul className="space-y-4">
            {s.topProducts.map((p) => (
              <li key={p.productId} title={`${p.name}: ${formatPrice(p.revenue)} from ${p.units} units`}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{p.name}</span>
                  <span className="font-mono text-umber tabular-nums">
                    {formatPrice(p.revenue)} · {p.units}u
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-sand">
                  <div className="h-1.5 rounded-full bg-cobalt" style={{ width: `${(p.revenue / maxTop) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-line bg-shell p-6">
          <h2 className="mb-5 flex items-center gap-2 font-medium">
            <AlertTriangle className="size-4 text-ochre" /> Low stock
          </h2>
          {s.lowStock.length === 0 ? (
            <p className="text-umber">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-line">
              {s.lowStock.map((p) => (
                <li key={p.productId} className="flex items-center justify-between py-3 text-sm">
                  <span>{p.name}</span>
                  <span className={p.stock === 0 ? 'label !text-oxide' : 'label !text-ochre'}>
                    {p.stock === 0 ? 'Sold out' : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/products" className="mt-4 inline-block text-sm text-cobalt hover:underline">
            Manage stock →
          </Link>
        </section>
      </div>
    </div>
  );
}
