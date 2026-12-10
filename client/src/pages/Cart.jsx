import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2, Banknote } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useFetch';
import { EmptyState, PageHeader, PageLoader, QuantityStepper, SmartImage } from '../components/ui';
import { FreeDeliveryBar } from '../components/layout/CartDrawer';
import { formatPrice } from '../utils/format';

export function OrderSummary({ totals, children, title = 'Order summary' }) {
  return (
    <div className="card space-y-3 p-6">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <div className="flex justify-between text-sm"><span className="text-ink-500">Subtotal</span><span>{formatPrice(totals.subtotal)}</span></div>
      <div className="flex justify-between text-sm text-brand-700"><span>Discount</span><span>{totals.discount > 0 ? `-${formatPrice(totals.discount)}` : formatPrice(0)}</span></div>
      <div className="flex justify-between text-sm"><span className="text-ink-500">Delivery charges</span><span>{totals.deliveryFee ? formatPrice(totals.deliveryFee) : <span className="font-semibold text-brand-700">Free</span>}</span></div>
      <div className="flex justify-between border-t border-dashed border-ink-900/10 pt-3 text-lg font-bold"><span>Grand total</span><span>{formatPrice(totals.total)}</span></div>
      {children}
    </div>
  );
}

export default function Cart() {
  useDocumentTitle('Your Cart');
  const { cart, loading, updateQuantity, removeItem, clear, busyId } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  if (loading) return <PageLoader />;

  return (
    <>
      <PageHeader title="Shopping Cart" crumbs={[{ label: 'Cart' }]} subtitle={cart.count ? `${cart.count} item${cart.count > 1 ? 's' : ''} in your cart` : undefined} />
      <div className="container-page py-8">
        {cart.items.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Looks like you haven’t added anything yet. Explore our fresh picks!"
                      action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="space-y-4">
              <FreeDeliveryBar totals={cart.totals} />
              <div className="card divide-y divide-ink-900/5">
                {cart.items.map((i) => (
                  <div key={i.productId} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                    <div className="flex flex-1 items-center gap-4">
                      <SmartImage src={i.product.image_url} alt={i.product.name} className="h-20 w-20 shrink-0 rounded-xl" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{i.product.category_name}</p>
                        <Link to={`/product/${i.product.slug}`} className="font-semibold hover:text-brand-700">{i.product.name}</Link>
                        <p className="text-sm text-ink-500">
                          {i.product.unit} · {formatPrice(i.unitPrice)}
                          {i.product.discount_price != null && <span className="ml-1 text-xs line-through">{formatPrice(i.product.price)}</span>}
                        </p>
                        {!i.available && <p className="text-xs font-semibold text-red-600">Only {i.product.stock} in stock — please reduce quantity</p>}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <QuantityStepper value={i.quantity} max={Math.min(i.product.stock, 99)} disabled={busyId === i.productId}
                                       onChange={(q) => updateQuantity(i.productId, q)} />
                      <p className="w-24 text-right font-bold">{formatPrice(i.lineTotal)}</p>
                      <button onClick={() => removeItem(i.productId)} className="rounded-full p-2 text-ink-500 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${i.product.name}`}>
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between">
                <Link to="/shop" className="btn-ghost">← Continue shopping</Link>
                <button onClick={clear} className="btn-ghost text-red-600 hover:bg-red-50">Clear cart</button>
              </div>
            </div>
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <OrderSummary totals={cart.totals}>
                <button className="btn-primary mt-2 w-full py-3" disabled={cart.items.some((i) => !i.available)} onClick={() => navigate('/checkout')}>
                  {user ? 'Proceed to checkout' : 'Log in & checkout'} <ArrowRight className="h-4 w-4" />
                </button>
                <p className="flex items-center justify-center gap-2 text-xs text-ink-500"><Banknote className="h-4 w-4" />Cash on Delivery available</p>
              </OrderSummary>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
