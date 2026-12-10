import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Header';
import { SocialIcon } from '../ui';

const SOCIALS = [
  { name: 'facebook', href: 'https://www.facebook.com/', label: 'Facebook' },
  { name: 'instagram', href: 'https://www.instagram.com/', label: 'Instagram' },
  { name: 'x', href: 'https://x.com/', label: 'X (Twitter)' },
  { name: 'youtube', href: 'https://www.youtube.com/', label: 'YouTube' },
];

export default function Footer() {
  return (
    <footer className="mt-20 bg-brand-950 text-brand-100">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo light />
          <p className="text-sm leading-relaxed text-brand-200/80">
            Pakistan’s neighbourhood grocery store, online. Farm-fresh produce, pantry staples and household essentials
            delivered to your doorstep.
          </p>
          <div className="flex gap-2">
            {SOCIALS.map((s) => (
              <a key={s.name} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}
                 className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-citrus-400 hover:text-ink-900">
                <SocialIcon name={s.name} />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-4 font-sans text-sm font-bold uppercase tracking-wider text-white">Shop</h3>
          <ul className="space-y-2 text-sm">
            {[['Fruits', 'fruits'], ['Vegetables', 'vegetables'], ['Dairy & Eggs', 'dairy-eggs'], ['Meat & Poultry', 'meat-poultry'], ['Bakery', 'bakery']].map(([l, s]) => (
              <li key={s}><Link to={`/shop?category=${s}`} className="hover:text-citrus-400">{l}</Link></li>
            ))}
            <li><Link to="/offers" className="hover:text-citrus-400">Today’s offers</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 font-sans text-sm font-bold uppercase tracking-wider text-white">Company</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-citrus-400">About us</Link></li>
            <li><Link to="/contact" className="hover:text-citrus-400">Contact</Link></li>
            <li><Link to="/account/orders" className="hover:text-citrus-400">Track your order</Link></li>
            <li><Link to="/wishlist" className="hover:text-citrus-400">Wishlist</Link></li>
            <li><Link to="/admin/login" className="hover:text-citrus-400">Admin panel</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 font-sans text-sm font-bold uppercase tracking-wider text-white">Get in touch</h3>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-citrus-400" />Plot 21, Main Boulevard, Gulberg III, Lahore, Pakistan</li>
            <li className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-citrus-400" /><a href="tel:+924235761234" className="hover:text-white">042-3576-1234</a></li>
            <li className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-citrus-400" /><a href="mailto:support@groceryfreshmart.pk" className="hover:text-white">support@groceryfreshmart.pk</a></li>
            <li className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-citrus-400" />Every day, 8:00 AM – 11:00 PM</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-brand-200/70 sm:flex-row">
          <p>© {new Date().getFullYear()} Grocery Fresh Mart. All rights reserved.</p>
          <p>Cash on Delivery available nationwide · Prices in PKR</p>
        </div>
      </div>
    </footer>
  );
}
