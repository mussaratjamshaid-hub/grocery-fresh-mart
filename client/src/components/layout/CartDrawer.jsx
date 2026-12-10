import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/format';
import { EmptyState, QuantityStepper, SmartImage } from '../ui';

export function FreeDeliveryBar({ totals }) {
  const net = totals.subtotal - totals.discount;
  const remaining = Math.max(totals.freeDeliveryThreshold - net, 0);
  const pct = Math.min((net / totals.freeDeliveryThreshold) * 100, 100);
  return (
    <div className="rounded-xl bg-brand-50 p-3">
      <p className="text-xs font-medium text-brand-800">
        {remaining > 0 ? <>Add <b>{formatPrice(remaining)}</b> more for <b>free delivery</b></> : <>🎉 You’ve unlocked <b>free delivery</b>!</>}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-100">
        <div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const { cart, drawerOpen, closeDrawer, updateQuantity, removeItem, busyId } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeDrawer();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;
  const go = (to) => { closeDrawer(); navigate(to); };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px]" onClick={closeDrawer} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md animate-slide-in flex-col bg-cream-50 shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-900/5 bg-white px-5 py-4">
          <h2 className="font-display text-xl font-semibold">Your cart <span className="text-ink-500">({cart.count})</span></h2>
          <button onClick={closeDrawer} className="rounded-full p-2 hover:bg-brand-50" aria-label="Close cart"><X className="h-5 w-5" /></button>
        </div>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 items-center p-5">
            <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Fresh groceries are just a click away."
                        action={<button className="btn-primary" onClick={() => go('/shop')}>Start shopping</button>} />
          </div>
        ) : (
          <>
            <div className="px-5 pt-4"><FreeDeliveryBar totals={cart.totals} /></div>
            <ul className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {cart.items.map((i) => (
                <li key={i.productId} className="flex gap-3 rounded-2xl bg-white p-3 shadow-card">
                  <SmartImage src={i.product.image_url} alt={i.product.name} className="h-20 w-20 shrink-0 rounded-xl" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/product/${i.product.slug}`} onClick={closeDrawer} className="line-clamp-2 text-sm font-semibold hover:text-brand-700">{i.product.name}</Link>
                      <button onClick={() => removeItem(i.productId)} className="text-ink-300 hover:text-red-600" aria-label={`Remove ${i.product.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-ink-500">{i.product.unit} · {formatPrice(i.unitPrice)}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QuantityStepper size="sm" value={i.quantity} max={Math.min(i.product.stock, 99)} disabled={busyId === i.productId}
                                       onChange={(q) => updateQuantity(i.productId, q)} />
                      <p className="text-sm font-bold">{formatPrice(i.lineTotal)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-ink-900/5 bg-white px-5 py-4">
              <div className="flex justify-between text-sm"><span className="text-ink-500">Subtotal</span><span>{formatPrice(cart.totals.subtotal)}</span></div>
              {cart.totals.discount > 0 && <div className="flex justify-between text-sm text-brand-700"><span>Discount</span><span>-{formatPrice(cart.totals.discount)}</span></div>}
              <div className="flex justify-between text-sm"><span className="text-ink-500">Delivery</span><span>{cart.totals.deliveryFee ? formatPrice(cart.totals.deliveryFee) : 'Free'}</span></div>
              <div className="flex justify-between border-t border-dashed border-ink-900/10 pt-3 text-lg font-bold"><span>Total</span><span>{formatPrice(cart.totals.total)}</span></div>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-outline" onClick={() => go('/cart')}>View cart</button>
                <button className="btn-primary" onClick={() => go('/checkout')}>Checkout</button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
