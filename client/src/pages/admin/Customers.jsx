import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mail, MessageSquare, Search, Users, X } from 'lucide-react';
import { api } from '../../api/client';
import { useFetch, useDocumentTitle } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, PageLoader, StatusBadge } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';
import { AdminPage } from './AdminLayout';

function CustomerModal({ id, onClose, onChanged }) {
  const toast = useToast();
  const { data, loading, setData } = useFetch(() => api.get(`/admin/customers/${id}`, { auth: 'admin' }), [id]);
  const toggle = async () => {
    try {
      const r = await api.patch(`/admin/customers/${id}/status`, { isActive: !data.is_active }, { auth: 'admin' });
      setData({ ...data, is_active: r.is_active }); onChanged();
      toast(r.is_active ? 'Account re-activated' : 'Account suspended');
    } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink-900/40" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-lift">
        <button onClick={onClose} className="absolute right-4 top-4 rounded-full p-1 hover:bg-brand-50" aria-label="Close"><X className="h-5 w-5" /></button>
        {loading || !data ? <PageLoader /> : (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-800">{data.name.charAt(0)}</span>
              <div><h2 className="font-display text-xl font-semibold">{data.name}</h2><p className="text-sm text-ink-500">{data.email} · {data.phone || 'No phone'}</p></div>
            </div>
            <p className="text-sm text-ink-500">Customer since {formatDate(data.created_at)} · <span className={data.is_active ? 'text-brand-700' : 'text-red-600'}>{data.is_active ? 'Active' : 'Suspended'}</span></p>
            <div>
              <h3 className="mb-2 text-sm font-bold">Addresses</h3>
              {data.addresses.length ? data.addresses.map((a) => <p key={a.id} className="text-sm text-ink-700">{a.label}: {a.address}, {a.city}</p>) : <p className="text-sm text-ink-500">None saved</p>}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-bold">Orders ({data.orders.length})</h3>
              <ul className="divide-y divide-ink-900/5 rounded-xl border border-ink-900/5">
                {data.orders.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <Link to={`/admin/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">{o.order_code}</Link>
                    <span className="text-ink-500">{formatDate(o.created_at)}</span>
                    <span className="ml-auto"><StatusBadge status={o.status} /></span>
                    <span className="w-20 text-right font-semibold">{formatPrice(o.total)}</span>
                  </li>
                ))}
                {!data.orders.length && <li className="px-3 py-2 text-sm text-ink-500">No orders yet</li>}
              </ul>
            </div>
            <button onClick={toggle} className={data.is_active ? 'btn-outline w-full border-red-200 text-red-600 hover:border-red-400 hover:bg-red-50' : 'btn-primary w-full'}>
              {data.is_active ? 'Suspend account' : 'Re-activate account'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminCustomers() {
  useDocumentTitle('Customers');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/customers', { auth: 'admin', params: { q: search } }), [search]);
  const viewing = params.get('view');

  return (
    <AdminPage title="Customers" subtitle={data ? `${data.length} registered customers` : ' '}>
      <form onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }} className="card relative p-4">
        <Search className="absolute left-7 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
        <input className="input pl-9" placeholder="Search by name, email or phone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
      </form>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <PageLoader /> : data.length === 0 ? <EmptyState icon={Users} title="No customers found" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-500">
              <tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Total spent</th><th className="px-4 py-3">Last order</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-ink-900/5">
              {data.map((c) => (
                <tr key={c.id} className="hover:bg-brand-50/40">
                  <td className="px-4 py-3"><p className="font-semibold">{c.name}{!c.is_active && <span className="chip ml-2 bg-red-100 text-red-700">Suspended</span>}</p><p className="text-xs text-ink-500">{c.email}</p></td>
                  <td className="px-4 py-3">{c.phone || '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-500">{formatDate(c.created_at)}</td>
                  <td className="px-4 py-3 tabular-nums">{c.order_count}</td>
                  <td className="px-4 py-3 font-semibold">{formatPrice(c.total_spent)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-500">{c.last_order_at ? formatDate(c.last_order_at) : '—'}</td>
                  <td className="px-4 py-3 text-right"><button className="btn-ghost px-3 py-1.5 text-brand-700" onClick={() => setParams({ view: c.id })}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {viewing && <CustomerModal id={viewing} onClose={() => setParams({})} onChanged={reload} />}
    </AdminPage>
  );
}

export function AdminMessages() {
  useDocumentTitle('Messages');
  const toast = useToast();
  const { data, loading, error, reload, setData } = useFetch(() => api.get('/admin/messages', { auth: 'admin' }), []);
  const markRead = async (m) => {
    try { const r = await api.patch(`/admin/messages/${m.id}/read`, {}, { auth: 'admin' }); setData(data.map((x) => (x.id === m.id ? r : x))); } catch (e) { toast(e.message, 'error'); }
  };
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  return (
    <AdminPage title="Contact messages" subtitle={`${data.filter((m) => !m.is_read).length} unread`}>
      {data.length === 0 ? <EmptyState icon={MessageSquare} title="No messages yet" text="Messages sent from the Contact page appear here." /> : (
        <div className="space-y-3">
          {data.map((m) => (
            <div key={m.id} className={`card p-5 ${m.is_read ? 'opacity-75' : 'border-l-4 border-l-brand-600'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{m.subject}</p>
                {!m.is_read && <span className="chip bg-brand-100 text-brand-800">New</span>}
                <span className="ml-auto text-xs text-ink-500">{formatDate(m.created_at, true)}</span>
              </div>
              <p className="mt-1 text-sm text-ink-500">{m.name} · {m.email}{m.phone ? ` · ${m.phone}` : ''}</p>
              <p className="mt-3 whitespace-pre-line text-sm text-ink-700">{m.message}</p>
              <div className="mt-4 flex gap-2">
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="btn-outline px-4 py-1.5"><Mail className="h-4 w-4" />Reply by email</a>
                {!m.is_read && <button onClick={() => markRead(m)} className="btn-ghost px-4 py-1.5">Mark as read</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminPage>
  );
}
