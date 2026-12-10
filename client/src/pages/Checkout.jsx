import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Banknote, CreditCard, Lock, MapPin } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useFetch, useDocumentTitle } from '../hooks/useFetch';
import { Field, PageHeader, PageLoader, SmartImage, Spinner } from '../components/ui';
import { OrderSummary } from './Cart';
import { formatPrice } from '../utils/format';

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala', 'Hyderabad'];
const PHONE = /^(\+92|0)3\d{9}$/;

function validate(f) {
  const e = {};
  if (f.fullName.trim().length < 2) e.fullName = 'Enter your full name';
  if (!PHONE.test(f.phone.trim())) e.phone = 'Enter a valid mobile number, e.g. 03001234567';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address';
  if (f.address.trim().length < 10) e.address = 'Enter your complete address (house, street, area)';
  if (!f.city.trim()) e.city = 'Choose your city';
  return e;
}

export default function Checkout() {
  useDocumentTitle('Checkout');
  const { user } = useAuth();
  const { cart, loading, refresh } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const addresses = useFetch(() => api.get('/auth/me/addresses'), []);
  const methods = useFetch(() => api.get('/orders/payment-methods', { auth: null }), []);
  const [form, setForm] = useState({ fullName: user.name, phone: user.phone || '', email: user.email, address: '', city: 'Lahore', notes: '', paymentMethod: 'cod', saveAddress: true });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState(null);

  useEffect(() => {
    const def = addresses.data?.[0];
    if (def && selectedAddress === null) applyAddress(def);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addresses.data]);

  function applyAddress(a) {
    setSelectedAddress(a.id);
    setForm((f) => ({ ...f, fullName: a.full_name, phone: a.phone, address: a.address, city: a.city, saveAddress: false }));
  }

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (['address', 'city', 'fullName', 'phone'].includes(k)) setSelectedAddress(-1);
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  if (loading) return <PageLoader />;
  if (!cart.items.length && !submitting) return <Navigate to="/cart" replace />;

  const submit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSubmitting(true);
    try {
      const order = await api.post('/orders', { ...form, saveAddress: selectedAddress === -1 || selectedAddress === null ? form.saveAddress : false });
      await refresh();
      navigate(`/order-success/${order.orderCode}`, { replace: true });
    } catch (err) {
      setErrors(err.errors || {});
      toast(err.message, 'error');
      if (err.status === 409) refresh();
      setSubmitting(false);
    }
  };

  const input = (k, props = {}) => (
    <input id={k} className={`input ${errors[k] ? 'input-error' : ''}`} value={form[k]} onChange={set(k)} {...props} />
  );

  return (
    <>
      <PageHeader title="Checkout" crumbs={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
      <form onSubmit={submit} noValidate className="container-page grid gap-8 py-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-5 flex items-center gap-2 font-display text-xl font-semibold"><MapPin className="h-5 w-5 text-brand-600" />Delivery details</h2>
            {addresses.data?.length > 0 && (
              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                {addresses.data.map((a) => (
                  <button type="button" key={a.id} onClick={() => applyAddress(a)}
                          className={`rounded-xl border p-3 text-left text-sm transition ${selectedAddress === a.id ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-500/20' : 'border-ink-900/10 hover:border-brand-400'}`}>
                    <p className="font-semibold">{a.label} · {a.full_name}</p>
                    <p className="text-ink-500">{a.address}, {a.city}</p>
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.fullName} htmlFor="fullName">{input('fullName', { autoComplete: 'name' })}</Field>
              <Field label="Phone number" error={errors.phone} htmlFor="phone">{input('phone', { autoComplete: 'tel', placeholder: '03001234567', inputMode: 'tel' })}</Field>
              <div className="sm:col-span-2"><Field label="Email" error={errors.email} htmlFor="email">{input('email', { type: 'email', autoComplete: 'email' })}</Field></div>
              <div className="sm:col-span-2">
                <Field label="Complete delivery address" error={errors.address} htmlFor="address">
                  {input('address', { autoComplete: 'street-address', placeholder: 'House #, Street, Block, Area' })}
                </Field>
              </div>
              <Field label="City" error={errors.city} htmlFor="city">
                <select id="city" className={`input ${errors.city ? 'input-error' : ''}`} value={form.city} onChange={set('city')}>
                  {CITIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Order notes (optional)" htmlFor="notes">{input('notes', { placeholder: 'e.g. Call before arriving' })}</Field>
            </div>
            {selectedAddress !== null && selectedAddress !== -1 ? null : (
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.saveAddress} onChange={set('saveAddress')} />
                Save this address for next time
              </label>
            )}
          </section>

          <section className="card p-6">
            <h2 className="mb-5 font-display text-xl font-semibold">Payment method</h2>
            <div className="space-y-3">
              <label className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 ${form.paymentMethod === 'cod' ? 'border-brand-600 bg-brand-50' : 'border-ink-900/10'}`}>
                <input type="radio" name="pm" value="cod" checked={form.paymentMethod === 'cod'} onChange={set('paymentMethod')} className="h-4 w-4 accent-brand-700" />
                <Banknote className="h-6 w-6 text-brand-700" />
                <div><p className="font-semibold">Cash on Delivery</p><p className="text-xs text-ink-500">Pay in cash when your order arrives</p></div>
              </label>
              {(() => {
                const card = methods.data?.find((m) => m.method === 'card');
                const enabled = card?.enabled;
                return (
                  <label className={`flex items-center gap-4 rounded-xl border p-4 ${enabled ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'} ${form.paymentMethod === 'card' ? 'border-brand-600 bg-brand-50' : 'border-ink-900/10'}`}>
                    <input type="radio" name="pm" value="card" disabled={!enabled} checked={form.paymentMethod === 'card'} onChange={set('paymentMethod')} className="h-4 w-4 accent-brand-700" />
                    <CreditCard className="h-6 w-6 text-ink-500" />
                    <div>
                      <p className="font-semibold">Credit / Debit card</p>
                      <p className="text-xs text-ink-500">{enabled ? 'Pay securely online' : 'Coming soon — online payments are not enabled yet'}</p>
                    </div>
                  </label>
                );
              })()}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <OrderSummary totals={cart.totals}>
            <ul className="max-h-60 space-y-3 overflow-y-auto border-y border-ink-900/5 py-3">
              {cart.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-3 text-sm">
                  <SmartImage src={i.product.image_url} alt={i.product.name} className="h-12 w-12 shrink-0 rounded-lg" />
                  <span className="flex-1">{i.product.name}<span className="block text-xs text-ink-500">× {i.quantity}</span></span>
                  <span className="font-semibold">{formatPrice(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <button className="btn-primary w-full py-3.5" disabled={submitting}>
              {submitting ? <Spinner className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              Place order · {formatPrice(cart.totals.total)}
            </button>
            <p className="text-center text-xs text-ink-500">By placing your order you agree to our delivery terms. <Link to="/contact" className="underline">Questions?</Link></p>
          </OrderSummary>
        </aside>
      </form>
    </>
  );
}
