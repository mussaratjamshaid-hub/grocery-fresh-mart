import { Link } from 'react-router-dom';
import { Award, Eye, HeartHandshake, Leaf, Recycle, ShieldCheck, Target, Thermometer, Truck } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useFetch';
import { PageHeader, SmartImage } from '../components/ui';
import { IMAGES } from '../utils/images';

const WHY = [
  { icon: Leaf, title: 'Farm-fresh, every day', text: 'We buy from growers each morning — no long cold-storage chains.' },
  { icon: Truck, title: 'Fast, reliable delivery', text: 'Same-day delivery slots across major cities, tracked from store to door.' },
  { icon: ShieldCheck, title: 'Halal & hygienic', text: 'Certified halal meat, cut and packed in a clean, controlled facility.' },
  { icon: Award, title: 'Honest pricing', text: 'Clear PKR prices, real discounts and no hidden checkout fees.' },
  { icon: HeartHandshake, title: 'Supporting local farmers', text: 'Fair, direct sourcing that keeps more money with the people who grow our food.' },
  { icon: Recycle, title: 'Less waste', text: 'Recyclable packaging and surplus produce donated to local food banks.' },
];

const PROMISES = [
  ['Quality checked twice', 'Every crate is inspected on arrival and again when your order is packed.'],
  ['Cold-chain delivery', 'Dairy, meat and frozen items travel in insulated, temperature-controlled bags.'],
  ['No-questions refund', 'If anything isn’t fresh, tell us within 24 hours for a replacement or refund.'],
];

export default function About() {
  useDocumentTitle('About Us');
  return (
    <>
      <PageHeader title="About Grocery Fresh Mart" subtitle="Your neighbourhood grocery store — now just a tap away." crumbs={[{ label: 'About Us' }]} />
      <section className="container-page grid items-center gap-10 py-14 lg:grid-cols-2">
        <div>
          <p className="eyebrow mb-2">Our story</p>
          <h2 className="section-title">Fresh food shouldn’t be a luxury</h2>
          <div className="mt-5 space-y-4 text-ink-700">
            <p>Grocery Fresh Mart started with a simple idea: families in Pakistan deserve the same fresh, high-quality groceries
              you’d pick yourself at the market — without the traffic, the haggling or the heavy bags.</p>
            <p>Today we work directly with farmers in Punjab and Sindh, trusted dairies and certified halal butchers to bring
              more than a dozen aisles of everyday essentials to your doorstep, priced fairly and delivered with care.</p>
          </div>
        </div>
        <SmartImage src={IMAGES.store} alt="Grocery store aisle with stocked shelves" className="aspect-[4/3] rounded-[2rem] shadow-lift" />
      </section>

      <section className="bg-white py-14">
        <div className="container-page grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl bg-brand-50 p-8">
            <Target className="h-10 w-10 text-brand-700" />
            <h3 className="mt-4 font-display text-2xl font-semibold">Our mission</h3>
            <p className="mt-3 text-ink-700">To make fresh, healthy and affordable groceries accessible to every household through dependable
              delivery, transparent prices and service that treats every order like it’s for our own family.</p>
          </div>
          <div className="rounded-3xl bg-cream-100 p-8">
            <Eye className="h-10 w-10 text-citrus-600" />
            <h3 className="mt-4 font-display text-2xl font-semibold">Our vision</h3>
            <p className="mt-3 text-ink-700">To become Pakistan’s most trusted online grocery store — connecting local farmers directly with
              city kitchens, cutting waste and raising the standard of freshness nationwide.</p>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <p className="eyebrow mb-1">Why choose us</p>
        <h2 className="section-title mb-8">Six reasons families shop with us</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-100 text-brand-700"><Icon className="h-6 w-6" /></span>
              <h3 className="mt-4 font-sans text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm text-ink-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page">
        <div className="grid overflow-hidden rounded-[2rem] bg-brand-900 text-white lg:grid-cols-2">
          <div className="p-8 sm:p-12">
            <Thermometer className="h-10 w-10 text-citrus-400" />
            <h2 className="mt-4 font-display text-3xl font-semibold">Our freshness &amp; quality promise</h2>
            <ul className="mt-6 space-y-5">
              {PROMISES.map(([t, d]) => (
                <li key={t}><p className="font-semibold text-citrus-400">{t}</p><p className="text-sm text-brand-100">{d}</p></li>
              ))}
            </ul>
            <Link to="/shop" className="btn-accent mt-8">Shop fresh today</Link>
          </div>
          <SmartImage src={IMAGES.produce} alt="Fresh vegetables" className="min-h-[300px]" />
        </div>
      </section>
    </>
  );
}
