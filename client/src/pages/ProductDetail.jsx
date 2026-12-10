import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, ShoppingCart, Truck, ShieldCheck, RefreshCw, PackageX, Star } from 'lucide-react';
import { api } from '../api/client';
import { useFetch, useDocumentTitle } from '../hooks/useFetch';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ProductGrid } from '../components/product/ProductCard';
import { EmptyState, ErrorState, PageLoader, QuantityStepper, SmartImage, Spinner, Stars } from '../components/ui';
import { discountPercent, effectivePrice, formatDate, formatPrice } from '../utils/format';

function ReviewForm({ productId, onDone }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (comment.trim().length < 3) return setError('Please write at least a few words');
    setBusy(true); setError('');
    try {
      await api.post(`/products/${productId}/reviews`, { rating, comment });
      toast('Thanks for your review!'); setComment(''); onDone();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-3 p-5" noValidate>
      <h3 className="font-semibold">Write a review</h3>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button type="button" key={i} onClick={() => setRating(i)} onMouseEnter={() => setHover(i)} role="radio" aria-checked={rating === i} aria-label={`${i} star`}>
            <Star className={`h-7 w-7 ${(hover || rating) >= i ? 'fill-citrus-400 text-citrus-400' : 'text-ink-300'}`} />
          </button>
        ))}
      </div>
      <textarea className={`input min-h-[90px] ${error ? 'input-error' : ''}`} value={comment} onChange={(e) => setComment(e.target.value)}
                placeholder="How was the freshness, taste and packaging?" maxLength={1000} aria-label="Review" />
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
      <button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Submit review</button>
    </form>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { addItem, busyId, quantityOf } = useCart();
  const { ids, toggle } = useWishlist();
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('details');
  const { data: p, loading, error, reload } = useFetch(() => api.get(`/products/${slug}`, { auth: null }), [slug]);
  useDocumentTitle(p?.name);
  useEffect(() => { setQty(1); setTab('details'); }, [slug]);

  if (loading && !p) return <PageLoader />;
  if (error) {
    return (
      <div className="container-page py-20">
        {error.status === 404
          ? <EmptyState icon={PackageX} title="Product not found" text="It may have been removed or the link is incorrect." action={<Link to="/shop" className="btn-primary">Back to shop</Link>} />
          : <ErrorState message={error.message} onRetry={reload} />}
      </div>
    );
  }

  const off = discountPercent(p);
  const out = p.stock < 1;
  const inCart = quantityOf(p.id);
  const maxQty = Math.max(Math.min(p.stock - inCart, 99), 1);

  return (
    <div className="container-page py-8">
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-xs text-ink-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-700">Home</Link><span>/</span>
        <Link to="/shop" className="hover:text-brand-700">Shop</Link><span>/</span>
        <Link to={`/shop?category=${p.category_slug}`} className="hover:text-brand-700">{p.category_name}</Link><span>/</span>
        <span className="text-ink-700">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="relative">
          <SmartImage src={p.image_url.replace('w=800', 'w=1200')} alt={p.name} className="aspect-square rounded-[2rem] shadow-card" />
          {off > 0 && <span className="chip absolute left-5 top-5 bg-citrus-400 px-3 py-1 text-sm text-ink-900">Save {off}%</span>}
        </div>

        <div className="flex flex-col">
          <Link to={`/shop?category=${p.category_slug}`} className="eyebrow">{p.category_name}</Link>
          <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Stars value={p.rating} showValue count={p.review_count} />
            {p.sold > 0 && <span className="text-xs text-ink-500">· {p.sold} sold</span>}
          </div>
          <div className="mt-5 flex items-end gap-3">
            <p className="text-3xl font-bold text-brand-800">{formatPrice(effectivePrice(p))}</p>
            {off > 0 && <p className="pb-1 text-lg text-ink-500 line-through">{formatPrice(p.price)}</p>}
            <p className="pb-1 text-sm text-ink-500">/ {p.unit}</p>
          </div>
          <p className="mt-5 text-ink-700">{p.description}</p>
          <p className={`mt-4 text-sm font-semibold ${out ? 'text-red-600' : p.stock <= 10 ? 'text-citrus-600' : 'text-brand-700'}`}>
            {out ? 'Out of stock' : p.stock <= 10 ? `Hurry — only ${p.stock} left` : 'In stock'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityStepper value={qty} onChange={setQty} max={maxQty} disabled={out} />
            <button className="btn-primary flex-1 py-3 sm:flex-none sm:px-10" disabled={out || busyId === p.id || inCart >= p.stock}
                    onClick={async () => { if (await addItem(p, qty)) setQty(1); }}>
              {busyId === p.id ? <Spinner className="h-4 w-4" /> : <ShoppingCart className="h-5 w-5" />}
              {out ? 'Out of stock' : inCart >= p.stock ? 'Max in cart' : 'Add to cart'}
            </button>
            <button onClick={() => toggle(p)} className="btn-outline h-12 w-12 p-0" aria-label={ids.has(p.id) ? 'Remove from wishlist' : 'Add to wishlist'}>
              <Heart className={`h-5 w-5 ${ids.has(p.id) ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
          </div>
          {inCart > 0 && <p className="mt-2 text-sm text-brand-700">{inCart} already in your cart</p>}

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[[Truck, 'Same-day delivery'], [ShieldCheck, 'Quality checked'], [RefreshCw, 'Easy returns']].map(([Icon, t]) => (
              <div key={t} className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm shadow-card"><Icon className="h-5 w-5 text-brand-600" />{t}</div>
            ))}
          </div>
        </div>
      </div>

      <section className="mt-14">
        <div className="flex gap-6 border-b border-ink-900/10" role="tablist">
          {[['details', 'Product details'], ['reviews', `Reviews (${p.review_count})`]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={`-mb-px border-b-2 pb-3 text-sm font-semibold ${tab === k ? 'border-brand-700 text-brand-800' : 'border-transparent text-ink-500 hover:text-ink-900'}`}>
              {l}
            </button>
          ))}
        </div>
        {tab === 'details' ? (
          <div className="grid gap-6 py-6 md:grid-cols-2">
            <div className="prose-sm space-y-3 text-ink-700">
              <p>{p.description}</p>
              {p.details && <p>{p.details}</p>}
            </div>
            <dl className="card divide-y divide-ink-900/5 text-sm">
              {[['Category', p.category_name], ['Pack size', p.unit], ['Availability', out ? 'Out of stock' : `${p.stock} in stock`], ['Price', `${formatPrice(effectivePrice(p))} per ${p.unit}`]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-5 py-3"><dt className="text-ink-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
              ))}
            </dl>
          </div>
        ) : (
          <div className="grid gap-6 py-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              {p.reviews.length === 0 && <p className="text-ink-500">No reviews yet. Be the first to review this product.</p>}
              {p.reviews.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 font-bold text-brand-800">{r.user_name.charAt(0)}</span>
                      <div><p className="text-sm font-semibold">{r.user_name}</p><p className="text-xs text-ink-500">{formatDate(r.created_at)}</p></div>
                    </div>
                    <Stars value={r.rating} size="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-3 text-sm text-ink-700">{r.comment}</p>
                </div>
              ))}
            </div>
            {user ? <ReviewForm productId={p.id} onDone={reload} /> : (
              <div className="card p-5 text-sm">
                <p className="mb-3 text-ink-700">Log in to share your experience with this product.</p>
                <Link to="/login" state={{ from: `/product/${p.slug}` }} className="btn-primary">Log in to review</Link>
              </div>
            )}
          </div>
        )}
      </section>

      {p.related.length > 0 && (
        <section className="mt-12">
          <h2 className="section-title mb-6">You may also like</h2>
          <ProductGrid products={p.related} />
        </section>
      )}
    </div>
  );
}
