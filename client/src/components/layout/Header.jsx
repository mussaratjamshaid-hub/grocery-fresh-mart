import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Menu, Package, Search, ShoppingCart, Truck, User, X, ChevronDown } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { effectivePrice, formatPrice } from '../../utils/format';
import { SmartImage } from '../ui';

export const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/categories', label: 'Categories' },
  { to: '/offers', label: 'Offers' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export function Logo({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Grocery Fresh Mart home">
      <svg viewBox="0 0 64 64" className="h-10 w-10 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={light ? '#fdfbf6' : '#16643b'} />
        <path d="M20 38c0-10 8-18 22-20-1 14-9 22-19 22h-3z" fill={light ? '#279b5a' : '#80d29f'} />
        <path d="M18 46c6-8 12-13 20-17" stroke={light ? '#16643b' : '#fdfbf6'} strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </svg>
      <div className="whitespace-nowrap leading-none">
        <p className={`font-display text-lg font-bold ${light ? 'text-white' : 'text-brand-800'}`}>Grocery Fresh</p>
        <p className={`text-[10px] font-bold uppercase tracking-[.3em] ${light ? 'text-brand-200' : 'text-citrus-600'}`}>Mart</p>
      </div>
    </Link>
  );
}

function SearchBox({ onDone, className = '' }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setSuggestions([]); return undefined; }
    const t = setTimeout(() => {
      api.get('/products/search/suggest', { params: { q: term }, auth: null }).then(setSuggestions).catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    setOpen(false);
    navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop');
    onDone?.();
  };

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form onSubmit={submit} role="search">
        <label htmlFor="site-search" className="sr-only">Search products</label>
        <input id="site-search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
               placeholder="Search fruits, milk, rice…" autoComplete="off"
               className="w-full rounded-full border border-ink-900/10 bg-cream-100 py-2.5 pl-11 pr-4 text-sm focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/15" />
        <button type="submit" aria-label="Search" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500">
          <Search className="h-[18px] w-[18px]" />
        </button>
      </form>
      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-ink-900/5 bg-white py-1 shadow-lift">
          {suggestions.map((p) => (
            <li key={p.id}>
              <Link to={`/product/${p.slug}`} onClick={() => { setOpen(false); setQ(''); onDone?.(); }}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-brand-50">
                <SmartImage src={p.image_url} alt={p.name} className="h-10 w-10 shrink-0 rounded-lg" />
                <span className="flex-1 text-sm font-medium">{p.name}<span className="block text-xs text-ink-500">{p.unit}</span></span>
                <span className="text-sm font-semibold text-brand-700">{formatPrice(effectivePrice(p))}</span>
              </Link>
            </li>
          ))}
          <li className="border-t border-ink-900/5">
            <button onClick={submit} className="w-full px-3 py-2 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50">
              See all results for “{q}”
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 hover:bg-brand-50" aria-expanded={open}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-[8rem] truncate text-sm font-semibold xl:block">{user.name.split(' ')[0]}</span>
        <ChevronDown className="h-4 w-4 text-ink-500" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-ink-900/5 bg-white py-2 shadow-lift" onClick={() => setOpen(false)}>
          <p className="truncate px-4 pb-2 text-xs text-ink-500">{user.email}</p>
          <Link to="/account" className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-brand-50"><User className="h-4 w-4" />My profile</Link>
          <Link to="/account/orders" className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-brand-50"><Package className="h-4 w-4" />My orders</Link>
          <Link to="/wishlist" className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-brand-50"><Heart className="h-4 w-4" />Wishlist</Link>
          <button onClick={() => { logout(); navigate('/'); }} className="flex w-full items-center gap-3 border-t border-ink-900/5 px-4 py-2 text-sm text-red-600 hover:bg-red-50">
            <LogOut className="h-4 w-4" />Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { user } = useAuth();
  const { cart, openDrawer } = useCart();
  const { ids } = useWishlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setMobileOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navClass = ({ isActive }) =>
    `relative whitespace-nowrap px-1 py-2 text-sm font-semibold transition ${isActive ? 'text-brand-700 after:absolute after:inset-x-1 after:-bottom-0.5 after:h-0.5 after:rounded after:bg-brand-600' : 'text-ink-700 hover:text-brand-700'}`;

  return (
    <>
      <div className="bg-brand-800 text-brand-50">
        <div className="container-page flex h-9 items-center justify-center gap-2 text-xs font-medium sm:justify-between">
          <p className="flex items-center gap-2"><Truck className="h-4 w-4 text-citrus-400" />
            Free delivery on orders above Rs. 3,000 · Same-day delivery in Lahore, Karachi &amp; Islamabad</p>
          <p className="hidden sm:block">Need help? <a href="tel:+924235761234" className="font-semibold hover:underline">042-3576-1234</a></p>
        </div>
      </div>

      <header className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur transition-shadow ${scrolled ? 'border-transparent shadow-card' : 'border-ink-900/5'}`}>
        <div className="container-page flex h-[72px] items-center gap-4 lg:gap-8">
          <button className="-ml-2 rounded-full p-2 hover:bg-brand-50 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-6 w-6" />
          </button>
          <Logo />
          <nav className="hidden items-center gap-4 lg:flex xl:gap-6" aria-label="Main">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={navClass}>{n.label}</NavLink>)}
          </nav>
          <SearchBox className="ml-auto hidden w-full max-w-sm xl:block" />
          <div className="ml-auto flex items-center gap-1 xl:ml-0">
            <Link to="/wishlist" className="relative hidden rounded-full p-2.5 hover:bg-brand-50 sm:block" aria-label="Wishlist">
              <Heart className="h-[22px] w-[22px]" />
              {ids.size > 0 && <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{ids.size}</span>}
            </Link>
            <button onClick={openDrawer} className="relative rounded-full p-2.5 hover:bg-brand-50" aria-label={`Cart, ${cart.count} items`}>
              <ShoppingCart className="h-[22px] w-[22px]" />
              <span className="absolute right-0.5 top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-citrus-400 px-1 text-[11px] font-bold text-ink-900">{cart.count}</span>
            </button>
            {user ? <AccountMenu /> : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/login" className="btn-ghost px-4">Login</Link>
                <Link to="/register" className="btn-primary px-4">Register</Link>
              </div>
            )}
          </div>
        </div>
        <div className="container-page pb-3 xl:hidden"><SearchBox /></div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink-900/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-80 max-w-[85%] flex-col bg-white p-5 shadow-lift">
            <div className="mb-6 flex items-center justify-between">
              <Logo />
              <button onClick={() => setMobileOpen(false)} className="rounded-full p-2 hover:bg-brand-50" aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end}
                         className={({ isActive }) => `rounded-xl px-4 py-3 font-semibold ${isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-700'}`}>
                  {n.label}
                </NavLink>
              ))}
              <NavLink to="/wishlist" className="rounded-xl px-4 py-3 font-semibold text-ink-700">Wishlist</NavLink>
            </nav>
            <div className="mt-auto flex flex-col gap-2 border-t border-ink-900/5 pt-4">
              {user ? (
                <>
                  <Link to="/account" className="btn-outline">My account</Link>
                  <Link to="/account/orders" className="btn-primary">My orders</Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-outline">Login</Link>
                  <Link to="/register" className="btn-primary">Create account</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
