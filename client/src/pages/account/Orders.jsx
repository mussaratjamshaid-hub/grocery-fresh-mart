import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Banknote, Check, ChevronRight, MapPin, Package, PackageX, XCircle } from 'lucide-react';
import { api } from '../../api/client';
import { useFetch, useDocumentTitle } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, PageLoader, SmartImage, Spinner, StatusBadge } from '../../components/ui';
import { formatDate, formatPrice, ORDER_FLOW } from '../../utils/format';

export default function Orders() {
  useDocumentTitle('My orders');
  const { data, loading, error, reload } = useFetch(() => api.get('/orders'), []);
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data.length) {
    return <EmptyState icon={Package} title="No orders yet" text="When you place an order, you can track it here." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />;
  }
  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-semibold">Order history</h2>
      {data.map((o) => (
        <Link key={o.id} to={`/account/orders/${o.order_code}`} className="card flex flex-col gap-4 p-5 transition hover:shadow-lift sm:flex-row sm:items-center">
          <div className="flex -space-x-3">
            {(o.images || []).filter(Boolean).map((src, i) => <SmartImage key={i} src={src} alt="" className="h-14 w-14 rounded-xl border-2 border-white" />)}
          </div>
          <div className="flex-1">
            <p className="font-semibold">{o.order_code}</p>
            <p className="text-sm text-ink-500">{formatDate(o.created_at, true)} · {o.item_count} item{o.item_count !== 1 && 's'}</p>
          </div>
          <StatusBadge status={o.status} />
          <p className="font-bold sm:w-28 sm:text-right">{formatPrice(o.total)}</p>
          <ChevronRight className="hidden h-5 w-5 text-ink-300 sm:block" />
        </Link>
      ))}
    </div>
  );
}

export function OrderTracker({ order }) {
  if (order.status === 'Cancelled') {
    const at = order.history.find((h) => h.status === 'Cancelled');
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-red-700">
        <XCircle className="h-6 w-6" />
        <div><p className="font-semibold">This order was cancelled</p>{at && <p className="text-sm">{formatDate(at.created_at, true)}{at.note ? ` · ${at.note}` : ''}</p>}</div>
      </div>
    );
  }
  const current = ORDER_FLOW.indexOf(order.status);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {ORDER_FLOW.map((s, i) => {
        const done = i <= current;
        const when = order.history.find((h) => h.status === s);
        return (
          <li key={s} className="relative flex flex-col items-center text-center">
            {i > 0 && <span className={`absolute right-1/2 top-4 h-1 w-full -translate-y-1/2 ${i <= current ? 'bg-brand-600' : 'bg-ink-900/10'}`} />}
            <span className={`relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 ${done ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-900/15 bg-white text-ink-300'}`}>
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <p className={`mt-2 text-xs font-semibold sm:text-sm ${done ? 'text-ink-900' : 'text-ink-300'}`}>{s}</p>
            {when && <p className="hidden text-[11px] text-ink-500 sm:block">{formatDate(when.created_at)}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderItems({ order }) {
  return (
    <div className="card divide-y divide-ink-900/5">
      {order.items.map((i) => (
        <div key={i.id} className="flex items-center gap-4 p-4">
          <SmartImage src={i.image_url} alt={i.product_name} className="h-16 w-16 shrink-0 rounded-xl" />
          <div className="flex-1">
            {i.slug ? <Link to={`/product/${i.slug}`} className="font-semibold hover:text-brand-700">{i.product_name}</Link> : <p className="font-semibold">{i.product_name}</p>}
            <p className="text-sm text-ink-500">{formatPrice(i.sale_price)} × {i.quantity}</p>
          </div>
          <p className="font-bold">{formatPrice(i.line_total)}</p>
        </div>
      ))}
      <div className="space-y-2 p-5 text-sm">
        <div className="flex justify-between"><span className="text-ink-500">Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
        {order.discount > 0 && <div className="flex justify-between text-brand-700"><span>Discount</span><span>-{formatPrice(order.discount)}</span></div>}
        <div className="flex justify-between"><span className="text-ink-500">Delivery</span><span>{order.delivery_fee ? formatPrice(order.delivery_fee) : 'Free'}</span></div>
        <div className="flex justify-between border-t border-dashed border-ink-900/10 pt-2 text-base font-bold"><span>Total</span><span>{formatPrice(order.total)}</span></div>
      </div>
    </div>
  );
}

export function OrderDetail() {
  const { code } = useParams();
  const toast = useToast();
  const [cancelling, setCancelling] = useState(false);
  const { data: order, loading, error, reload, setData } = useFetch(() => api.get(`/orders/${code}`), [code]);
  useDocumentTitle(`Order ${code}`);
  if (loading) return <PageLoader />;
  if (error) return error.status === 404
    ? <EmptyState icon={PackageX} title="Order not found" action={<Link to="/account/orders" className="btn-primary">Back to orders</Link>} />
    : <ErrorState message={error.message} onRetry={reload} />;

  const cancel = async () => {
    if (!window.confirm('Cancel this order? Items will be returned to stock.')) return;
    setCancelling(true);
    try { setData(await api.post(`/orders/${code}/cancel`)); toast('Order cancelled'); } catch (e) { toast(e.message, 'error'); } finally { setCancelling(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/account/orders" className="text-sm text-ink-500 hover:text-brand-700">← All orders</Link>
        <h2 className="w-full font-display text-2xl font-semibold sm:w-auto">Order {order.order_code}</h2>
        <StatusBadge status={order.status} />
        {['Pending', 'Confirmed'].includes(order.status) && (
          <button onClick={cancel} disabled={cancelling} className="btn-ghost ml-auto text-red-600 hover:bg-red-50">{cancelling && <Spinner className="h-4 w-4" />}Cancel order</button>
        )}
      </div>
      <p className="text-sm text-ink-500">Placed on {formatDate(order.created_at, true)}</p>
      <div className="card p-6"><h3 className="mb-6 font-semibold">Order status</h3><OrderTracker order={order} /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <OrderItems order={order} />
        <div className="space-y-4">
          <div className="card p-5 text-sm">
            <h3 className="mb-2 flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-brand-600" />Delivery address</h3>
            <p>{order.customer_name}</p><p className="text-ink-500">{order.phone}</p><p className="text-ink-500">{order.address}, {order.city}</p>
            {order.notes && <p className="mt-2 italic text-ink-500">“{order.notes}”</p>}
          </div>
          <div className="card p-5 text-sm">
            <h3 className="mb-2 flex items-center gap-2 font-semibold"><Banknote className="h-4 w-4 text-brand-600" />Payment</h3>
            <p>{order.payment_method === 'cod' ? 'Cash on Delivery' : 'Card'}</p>
            <p className="text-ink-500">Status: {order.payment?.status || 'Pending'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
