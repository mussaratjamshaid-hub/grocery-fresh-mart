import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import { useFetch, useDocumentTitle } from '../hooks/useFetch';
import { ErrorState, PageLoader } from '../components/ui';
import { OrderItems, OrderTracker } from './account/Orders';

export default function OrderSuccess() {
  const { code } = useParams();
  useDocumentTitle('Order confirmed');
  const { data: order, loading, error, reload } = useFetch(() => api.get(`/orders/${code}`), [code]);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-16"><ErrorState message={error.message} onRetry={reload} /></div>;
  return (
    <div className="container-page max-w-3xl py-12">
      <div className="text-center">
        <div className="mx-auto grid h-20 w-20 animate-fade-up place-items-center rounded-full bg-brand-100 text-brand-700"><CheckCircle2 className="h-11 w-11" /></div>
        <h1 className="mt-5 font-display text-3xl font-semibold sm:text-4xl">Thank you, your order is placed!</h1>
        <p className="mt-2 text-ink-500">Order ID <span className="rounded-lg bg-brand-50 px-2 py-0.5 font-mono font-semibold text-brand-800">{order.order_code}</span> · A confirmation is saved in your account.</p>
        <p className="mt-1 text-sm text-ink-500">Please keep <b>Rs. {Math.round(order.total).toLocaleString('en-PK')}</b> ready — payment is collected in cash on delivery.</p>
      </div>
      <div className="card mt-10 p-6"><OrderTracker order={order} /></div>
      <div className="mt-6"><OrderItems order={order} /></div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/account/orders/${order.order_code}`} className="btn-primary">Track this order</Link>
        <Link to="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </div>
  );
}
