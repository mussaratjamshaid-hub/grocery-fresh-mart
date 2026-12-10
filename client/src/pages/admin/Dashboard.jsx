import { Link } from 'react-router-dom';
import { AlertCircle, Banknote, Boxes, ClipboardList, TrendingUp, Users } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api/client';
import { useFetch, useDocumentTitle } from '../../hooks/useFetch';
import { ErrorState, PageLoader, SmartImage, StatusBadge } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';
import { AdminPage } from './AdminLayout';

const STATUS_COLORS = { Pending: '#f59e0b', Confirmed: '#0ea5e9', Processing: '#6366f1', Shipped: '#8b5cf6', Delivered: '#197d47', Cancelled: '#dc2626' };
const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${Math.round(n)}`);

function Stat({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}><Icon className="h-6 w-6" /></span>
      <div className="min-w-0">
        <p className="text-sm text-ink-500">{label}</p>
        <p className="truncate text-2xl font-bold tabular-nums">{value}</p>
        {sub && <p className="text-xs text-ink-500">{sub}</p>}
      </div>
    </div>
  );
}

function ChartCard({ title, children, className = '' }) {
  return <div className={`card p-5 ${className}`}><h2 className="mb-4 font-sans text-base font-bold">{title}</h2>{children}</div>;
}

const tooltipStyle = { borderRadius: 12, border: '1px solid rgba(20,35,27,.08)', boxShadow: '0 10px 30px -8px rgba(20,35,27,.18)', fontSize: 12 };

export default function Dashboard() {
  useDocumentTitle('Admin dashboard');
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/stats', { auth: 'admin' }), []);
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  const t = data.totals;
  const revenue = data.revenueByDay.map((d) => ({ ...d, label: new Date(d.date).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' }) }));

  return (
    <AdminPage title="Dashboard" subtitle="Live overview of your store, calculated from the database.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Banknote} label="Total sales" value={formatPrice(t.total_sales)} sub={`${formatPrice(t.sales_30d)} in last 30 days`} tone="bg-brand-100 text-brand-700" />
        <Stat icon={ClipboardList} label="Total orders" value={t.total_orders} sub={`${t.pending_orders} pending · avg ${formatPrice(t.avg_order_value)}`} tone="bg-amber-100 text-amber-700" />
        <Stat icon={Users} label="Total customers" value={t.total_customers} sub="Registered accounts" tone="bg-sky-100 text-sky-700" />
        <Stat icon={Boxes} label="Total products" value={t.total_products} sub={`${data.lowStock.length} low on stock`} tone="bg-violet-100 text-violet-700" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard title="Revenue · last 30 days" className="xl:col-span-2">
          <div className="h-72">
            <ResponsiveContainer>
              <AreaChart data={revenue} margin={{ left: -10, right: 8, top: 5 }}>
                <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#279b5a" stopOpacity={0.35} /><stop offset="100%" stopColor="#279b5a" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8ece9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5d6d63' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={20} />
                <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#5d6d63' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => (n === 'revenue' ? [formatPrice(v), 'Revenue'] : [v, 'Orders'])} />
                <Area type="monotone" dataKey="revenue" stroke="#197d47" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Orders by status">
          <div className="h-52">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.ordersByStatus.filter((s) => s.count > 0)} dataKey="count" nameKey="status" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                  {data.ordersByStatus.filter((s) => s.count > 0).map((s) => <Cell key={s.status} fill={STATUS_COLORS[s.status]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {data.ordersByStatus.map((s) => (
              <li key={s.status} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[s.status] }} />{s.status}<span className="ml-auto font-semibold tabular-nums">{s.count}</span>
              </li>
            ))}
          </ul>
        </ChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Top-selling products (units)">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={data.topProducts} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e8ece9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#5d6d63' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11, fill: '#33443a' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Units sold']} cursor={{ fill: '#effaf2' }} />
                <Bar dataKey="quantity" fill="#279b5a" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Sales by category">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={data.salesByCategory} margin={{ left: -10, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8ece9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#5d6d63' }} tickLine={false} axisLine={false} interval={0} angle={-30} textAnchor="end" height={60} />
                <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#5d6d63' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatPrice(v), 'Revenue']} cursor={{ fill: '#effaf2' }} />
                <Bar dataKey="revenue" fill="#f9b234" radius={[6, 6, 0, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-sans text-base font-bold">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr><th className="px-5 py-2.5">Order</th><th className="px-5 py-2.5">Customer</th><th className="px-5 py-2.5">Date</th><th className="px-5 py-2.5">Status</th><th className="px-5 py-2.5 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-900/5">
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-brand-50/50">
                    <td className="px-5 py-3"><Link to={`/admin/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">{o.order_code}</Link></td>
                    <td className="px-5 py-3">{o.customer_name}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-ink-500">{formatDate(o.created_at)}</td>
                    <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-5 py-3 text-right font-semibold">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-sans text-base font-bold"><AlertCircle className="h-4 w-4 text-citrus-600" />Low stock</h2>
          {data.lowStock.length === 0 ? <p className="text-sm text-ink-500">All products are well stocked.</p> : (
            <ul className="space-y-3">
              {data.lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <SmartImage src={p.image_url} alt={p.name} className="h-10 w-10 shrink-0 rounded-lg" />
                  <Link to={`/admin/products/${p.id}/edit`} className="flex-1 text-sm font-medium hover:text-brand-700">{p.name}</Link>
                  <span className={`chip ${p.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{p.stock} left</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 rounded-xl bg-brand-50 p-3 text-xs text-brand-800"><TrendingUp className="mb-1 h-4 w-4" />Revenue excludes cancelled orders. Charts update with every new order.</div>
        </div>
      </div>
    </AdminPage>
  );
}
