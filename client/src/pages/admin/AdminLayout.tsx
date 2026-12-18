import { DEMO_ADMIN } from '@shared/seed';
import { LayoutDashboard, LogOut, Package, Receipt } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ADMIN_TOKEN_KEY, api } from '../../api';
import { Wordmark } from '../../components/Layout';
import { Button, Field } from '../../components/ui';
import { cx } from '../../lib/cx';
import { errorMessage } from '../../lib/errors';

export default function AdminLayout() {
  const [token, setToken] = useState(() => localStorage.getItem(ADMIN_TOKEN_KEY));

  if (!token) return <AdminLogin onLogin={setToken} />;

  const logout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
  };

  const items = [
    { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/orders', label: 'Orders', icon: Receipt },
  ];

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 pt-10 lg:grid-cols-[200px_1fr] lg:px-8">
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <p className="label mb-4 hidden lg:block">Studio admin</p>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {items.map(({ to, end, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition',
                  isActive ? 'bg-ink text-paper' : 'text-umber hover:bg-sand hover:text-ink',
                )
              }
            >
              <Icon className="size-4" strokeWidth={1.75} /> {label}
            </NavLink>
          ))}
          <button onClick={logout} className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-umber hover:bg-sand hover:text-ink lg:mt-6">
            <LogOut className="size-4" strokeWidth={1.75} /> Sign out
          </button>
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet context={{ logout }} />
      </div>
    </div>
  );
}

function AdminLogin({ onLogin }: { onLogin: (token: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token } = await api.admin.login(email, password);
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
      onLogin(token);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-20">
      <Wordmark className="text-6xl" />
      <h1 className="mt-8 font-serif text-4xl font-[400] tracking-[-0.025em]">Studio admin</h1>
      <p className="mt-2 text-umber">Manage products, stock and orders.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-sm text-oxide">{error}</p>}
        <Button type="submit" loading={busy} className="w-full">
          Sign in
        </Button>
      </form>
      <button
        type="button"
        onClick={() => {
          setEmail(DEMO_ADMIN.email);
          setPassword(DEMO_ADMIN.password);
        }}
        className="mt-6 w-full rounded-xl border border-dashed border-line px-4 py-3 text-start text-sm text-umber hover:border-umber"
      >
        <span className="label block !text-ochre">Demo account</span>
        <span className="font-mono">{DEMO_ADMIN.email}</span> · <span className="font-mono">{DEMO_ADMIN.password}</span>
      </button>
    </div>
  );
}
