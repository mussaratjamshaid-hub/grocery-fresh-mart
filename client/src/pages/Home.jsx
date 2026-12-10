import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgePercent, Banknote, Headphones, Leaf, Quote, Send, Sparkles, Truck, ShieldCheck } from 'lucide-react';
import { api } from '../api/client';
import { useFetch, useDocumentTitle } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { ProductGrid } from '../components/product/ProductCard';
import CategoryCard from '../components/product/CategoryCard';
import { SectionHeading, SmartImage, Spinner, Stars } from '../components/ui';
import { IMAGES } from '../utils/images';

const products = (params) => () => api.get('/products', { params, auth: null }).then((r) => r.items);

function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-cream-50 to-cream-100">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="container-page grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:py-20">
        <div className="animate-fade-up">
          <span className="chip mb-5 bg-white text-brand-700 shadow-sm"><Leaf className="h-3.5 w-3.5" />100% fresh · Sourced daily from local farms</span>
          <h1 className="font-display text-4xl font-semibold leading-[1.08] text-ink-900 sm:text-5xl xl:text-6xl">
            Fresh Groceries, <span className="relative whitespace-nowrap text-brand-700">Delivered
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 9c50-6 130-8 196-3" stroke="#f9b234" strokeWidth="4" fill="none" strokeLinecap="round" />
              </svg>
            </span> to Your Doorstep.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-ink-500">
            Shop farm-fresh fruits, vegetables, dairy, halal meat and everyday essentials at honest prices —
            delivered the same day across Lahore, Karachi and Islamabad.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className="btn-primary px-7 py-3.5 text-base">Shop Now <ArrowRight className="h-5 w-5" /></Link>
            <Link to="/categories" className="btn-outline px-7 py-3.5 text-base">Explore Categories</Link>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
            {[['48+', 'Fresh products'], ['12', 'Categories'], ['60 min', 'Express delivery']].map(([v, l]) => (
              <div key={l}><dt className="sr-only">{l}</dt><dd className="font-display text-2xl font-semibold text-brand-800">{v}</dd><p className="text-xs text-ink-500">{l}</p></div>
            ))}
          </dl>
        </div>
        <div className="relative animate-fade-up [animation-delay:150ms]">
          <SmartImage src={IMAGES.hero} alt="Fresh vegetables and produce" className="aspect-[5/4] rounded-[2rem] shadow-lift" fetchpriority="high" />
          <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl bg-white p-3 pr-5 shadow-lift sm:-left-8">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-100 text-brand-700"><Truck className="h-6 w-6" /></span>
            <div><p className="text-sm font-bold">Free delivery</p><p className="text-xs text-ink-500">on orders over Rs. 3,000</p></div>
          </div>
          <div className="absolute -right-2 top-6 hidden items-center gap-2 rounded-2xl bg-white p-3 shadow-lift sm:flex">
            <Leaf className="h-4 w-4 text-brand-600" /><p className="text-xs font-semibold">Hand-picked every morning</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const PERKS = [
  { icon: Truck, title: 'Same-day delivery', text: 'Order by 6 PM, get it today' },
  { icon: Leaf, title: 'Freshness promise', text: 'Not fresh? Full refund' },
  { icon: Banknote, title: 'Cash on Delivery', text: 'Pay when it arrives' },
  { icon: Headphones, title: 'Friendly support', text: '8 AM – 11 PM, every day' },
];

function Perks() {
  return (
    <section className="container-page -mt-2 py-10">
      <div className="grid grid-cols-2 gap-3 rounded-3xl bg-white p-4 shadow-card sm:p-6 lg:grid-cols-4">
        {PERKS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3 rounded-2xl p-2">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Icon className="h-6 w-6" /></span>
            <div><p className="text-sm font-bold">{title}</p><p className="text-xs text-ink-500">{text}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function PromoBanners() {
  return (
    <section className="container-page grid gap-5 py-10 md:grid-cols-2">
      <Link to="/offers" className="group relative flex min-h-[220px] overflow-hidden rounded-3xl">
        <SmartImage src={IMAGES.fruits} alt="Fresh fruit selection" className="absolute inset-0" imgClassName="transition duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/90 via-brand-900/60 to-transparent" />
        <div className="relative flex max-w-xs flex-col justify-center p-8 text-white">
          <span className="chip mb-3 w-fit bg-citrus-400 text-ink-900"><BadgePercent className="h-3.5 w-3.5" />Weekly deals</span>
          <h3 className="font-display text-3xl font-semibold">Up to 15% off fresh favourites</h3>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-citrus-400">Shop offers <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
        </div>
      </Link>
      <Link to="/shop?category=household-items" className="group relative flex min-h-[220px] overflow-hidden rounded-3xl bg-citrus-400">
        <SmartImage src={IMAGES.delivery} alt="Grocery delivery box" className="absolute inset-y-0 right-0 w-1/2" imgClassName="transition duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-r from-citrus-400 via-citrus-400/90 to-transparent" />
        <div className="relative flex max-w-xs flex-col justify-center p-8 text-ink-900">
          <span className="chip mb-3 w-fit bg-ink-900 text-white"><Sparkles className="h-3.5 w-3.5" />Stock up</span>
          <h3 className="font-display text-3xl font-semibold">Monthly pantry, delivered free</h3>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">Free delivery over Rs. 3,000 <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
        </div>
      </Link>
    </section>
  );
}

function ProductSection({ eyebrow, title, params, link, bg }) {
  const { data, loading } = useFetch(products(params), [JSON.stringify(params)]);
  return (
    <section className={bg ? 'bg-white py-14' : 'py-10'}>
      <div className="container-page">
        <SectionHeading eyebrow={eyebrow} title={title}
                        action={<Link to={link} className="hidden items-center gap-1 text-sm font-semibold text-brand-700 hover:underline sm:flex">View all <ArrowRight className="h-4 w-4" /></Link>} />
        <ProductGrid products={data || []} loading={loading} skeletons={params.limit} />
        <Link to={link} className="btn-outline mt-6 w-full sm:hidden">View all</Link>
      </div>
    </section>
  );
}

function Testimonials() {
  const { data } = useFetch(() => api.get('/testimonials', { auth: null }), []);
  if (!data?.length) return null;
  return (
    <section className="bg-brand-900 py-16 text-white">
      <div className="container-page">
        <p className="eyebrow mb-1 text-citrus-400">Loved by families</p>
        <h2 className="mb-8 font-display text-3xl font-semibold">What our customers say</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {data.slice(0, 3).map((t) => (
            <figure key={t.id} className="flex flex-col rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
              <Quote className="h-8 w-8 text-citrus-400" />
              <blockquote className="mt-3 flex-1 text-lg leading-relaxed text-brand-50">“{t.comment}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-citrus-400 font-bold text-ink-900">{t.user_name.charAt(0)}</span>
                <div>
                  <p className="font-semibold">{t.user_name}</p>
                  <p className="text-xs text-brand-200">Bought {t.product_name}</p>
                </div>
                <div className="ml-auto"><Stars value={t.rating} size="h-3.5 w-3.5" /></div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Newsletter() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email address');
    setBusy(true); setError('');
    try {
      const r = await api.post('/newsletter', { email }, { auth: null });
      toast(r.message); setEmail('');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <section className="container-page py-16">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-700 to-brand-900 px-6 py-12 text-center text-white sm:px-12">
        <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-citrus-400/20 blur-2xl" />
        <h2 className="font-display text-3xl font-semibold sm:text-4xl">Get fresh deals in your inbox</h2>
        <p className="mx-auto mt-3 max-w-lg text-brand-100">Weekly offers, seasonal arrivals and recipes. No spam — unsubscribe any time.</p>
        <form onSubmit={submit} className="mx-auto mt-8 flex max-w-md flex-col gap-2 sm:flex-row" noValidate>
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input id="newsletter-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                 className="flex-1 rounded-full border-0 px-5 py-3 text-ink-900 focus:outline-none focus:ring-4 focus:ring-citrus-400/50" />
          <button className="btn-accent px-6 py-3" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}Subscribe</button>
        </form>
        {error && <p className="mt-2 text-sm font-medium text-red-200">{error}</p>}
      </div>
    </section>
  );
}

export default function Home() {
  useDocumentTitle('');
  const cats = useFetch(() => api.get('/categories', { auth: null }), []);
  return (
    <>
      <Hero />
      <Perks />
      <section className="container-page py-10">
        <SectionHeading eyebrow="Browse" title="Shop by category"
                        action={<Link to="/categories" className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">All categories <ArrowRight className="h-4 w-4" /></Link>} />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {cats.loading
            ? Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-cream-200" />)
            : (cats.data || []).map((c) => <CategoryCard key={c.id} category={c} />)}
        </div>
      </section>
      <ProductSection eyebrow="Customer favourites" title="Best-selling products" params={{ sort: 'best_selling', limit: 8 }} link="/shop?sort=best_selling" bg />
      <PromoBanners />
      <ProductSection eyebrow="Limited time" title="Today’s special offers" params={{ onSale: true, sort: 'discount', limit: 4 }} link="/offers" />
      <ProductSection eyebrow="Just in" title="Fresh arrivals" params={{ sort: 'newest', limit: 8 }} link="/shop?sort=newest" bg />
      <section className="container-page grid items-center gap-8 py-14 lg:grid-cols-2">
        <SmartImage src={IMAGES.produce} alt="Colourful fresh vegetables" className="aspect-[16/10] rounded-[2rem]" />
        <div>
          <p className="eyebrow mb-2">Why Grocery Fresh Mart</p>
          <h2 className="section-title">From farm to your kitchen in under 24 hours</h2>
          <p className="mt-4 text-ink-500">We buy directly from growers in Punjab and Sindh every morning, quality-check every crate and deliver in temperature-controlled bags.</p>
          <ul className="mt-6 space-y-3">
            {['Hand-picked produce, quality checked twice', 'Halal-certified meat cut in our own hygienic facility', 'Transparent prices in PKR — no hidden charges'].map((t) => (
              <li key={t} className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />{t}</li>
            ))}
          </ul>
          <Link to="/about" className="btn-primary mt-8">Our story <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
      <Testimonials />
      <Newsletter />
    </>
  );
}
