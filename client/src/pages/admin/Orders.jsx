import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ClipboardList, Mail, MapPin, Phone, Search, User } from 'lucide-react';
import { api } from '../../api/client';
import { useFetch, useDocumentTitle } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, PageLoader, Pagination, Spinner, StatusBadge } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';
import { OrderItems, OrderTracker } from '../account/Orders';
import { AdminPage } from './AdminLayout';

const STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const NEXT = { Pending: ['Confirmed', 'Processing', 'Cancelled'], Confirmed: ['Processing', 'Shipped', 'Cancelled'], Processing: ['Shipped', 'Cancelled'], Shipped: ['Delivered', 'Cancelled'], Delivered: [], Cancelled: [] };

export default function AdminOrders() {
  useDocumentTitle('Manage orders');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const query = Object.fromEntries(params);
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/orders', { auth: 'admin', params: query }), [params.toString()]);
  const set = (k, v) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setParams(n); };

  return (
    <AdminPage title="Orders" subtitle={data ? `${data.total} orders` : ' '}>
      <div className="card space-y-3 p-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {['', ...STATUSES].map((s) => (
            <button key={s || 'all'} onClick={() => set('status', s)}
                    className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${(query.status || '') === s ? 'bg-brand-700 text-white' : 'bg-cream-100 text-ink-700 hover:bg-brand-50'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); set('q', q.trim()); }} className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input className="input pl-9" placeholder="Search by order ID, customer name or phone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" />
        </form>
      </div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <PageLoader /> : data.items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No orders found" text="Try a different status or search term." />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr><th className="px-4 py-3">Order ID</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-900/5">
                {data.items.map((o) => (
                  <tr key={o.id} className="hover:bg-brand-50/40">
                    <td className="px-4 py-3"><Link to={`/admin/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">{o.order_code}</Link></td>
                    <td className="px-4 py-3"><p className="font-medium">{o.customer_name}</p><p className="text-xs text-ink-500">{o.phone}</p></td>
                    <td className="px-4 py-3">{o.city}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-500">{formatDate(o.created_at, true)}</td>
                    <td className="px-4 py-3 uppercase text-ink-500">{o.payment_method}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-right font-semibold">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => set('page', p)} />
        </>
      )}
    </AdminPage>
  );
}

export function AdminOrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data: order, loading, error, reload, setData } = useFetch(() => api.get(`/admin/orders/${id}`, { auth: 'admin' }), [id]);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useDocumentTitle(order ? `Order ${order.order_code}` : 'Order');
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  const options = NEXT[order.status];

  const update = async (e) => {
    e.preventDefault();
    if (!status) return;
    if (status === 'Cancelled' && !window.confirm('Cancel this order? Stock will be returned to inventory.')) return;
    setBusy(true);
    try {
      setData(await api.patch(`/admin/orders/${id}/status`, { status, note }, { auth: 'admin' }));
      toast(`Order marked as ${status}`); setStatus(''); setNote('');
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <AdminPage title={`Order ${order.order_code}`} subtitle={`Placed ${formatDate(order.created_at, true)}`}
               actions={<div className="flex items-center gap-3"><StatusBadge status={order.status} /><Link to="/admin/orders" className="btn-ghost">← All orders</Link></div>}>
      <div className="card p-6"><OrderTracker order={order} /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <OrderItems order={order} />
          <div className="card p-5">
            <h3 className="mb-3 font-semibold">Status history</h3>
            <ol className="space-y-3 border-l-2 border-brand-100 pl-4">
              {order.history.map((h, i) => (
                <li key={i} className="relative text-sm">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white" />
                  <p className="font-semibold">{h.status}</p>
                  <p className="text-xs text-ink-500">{formatDate(h.created_at, true)}{h.note ? ` · ${h.note}` : ''}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="space-y-4">
          <form onSubmit={update} className="card space-y-3 p-5">
            <h3 className="font-semibold">Update status</h3>
            {options.length === 0 ? <p className="text-sm text-ink-500">This order is {order.status.toLowerCase()} — no further changes.</p> : (
              <>
                <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="New status">
                  <option value="">Choose next status…</option>
                  {options.map((s) => <option key={s}>{s}</option>)}
                </select>
                <input className="input" placeholder="Note (optional), e.g. rider name" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} aria-label="Status note" />
                <button className="btn-primary w-full" disabled={!status || busy}>{busy && <Spinner className="h-4 w-4" />}Update order</button>
              </>
            )}
          </form>
          <div className="card space-y-2 p-5 text-sm">
            <h3 className="font-semibold">Customer</h3>
            <p className="flex items-center gap-2"><User className="h-4 w-4 text-brand-600" /><Link to={`/admin/customers?view=${order.user_id}`} className="hover:underline">{order.customer_name}</Link></p>
            <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-600" /><a href={`tel:${order.phone}`} className="hover:underline">{order.phone}</a></p>
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-600" /><a href={`mailto:${order.email}`} className="hover:underline">{order.email}</a></p>
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{order.address}, {order.city}</p>
            {order.notes && <p className="rounded-lg bg-cream-100 p-2 italic">“{order.notes}”</p>}
          </div>
          <div className="card space-y-1 p-5 text-sm">
            <h3 className="font-semibold">Payment</h3>
            <p>{order.payment_method === 'cod' ? 'Cash on Delivery' : 'Card'}</p>
            <p className="text-ink-500">Status: <b>{order.payment?.status}</b>{order.payment?.paid_at && ` · ${formatDate(order.payment.paid_at, true)}`}</p>
          </div>
        </div>
      </div>
    </AdminPage>
  );
}
