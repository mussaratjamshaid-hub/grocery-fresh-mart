import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Boxes, ClipboardList, ExternalLink, LayoutDashboard, LogOut, Menu, MessageSquare, Tag, Users, X, Leaf } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { PageLoader } from '../../components/ui';

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/products', label: 'Products', icon: Boxes },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/messages', label: 'Messages', icon: MessageSquare },
];

export function AdminPage({ title, subtitle, actions, children }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h1>
          {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

export default function AdminLayout() {
  const { admin, loading, logout } = useAdminAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  if (loading) return <PageLoader label="Checking admin session…" />;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/admin" className="flex items-center gap-2 px-3 py-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-white"><Leaf className="h-5 w-5" /></span>
        <div className="leading-tight"><p className="font-display font-bold text-white">Fresh Mart</p><p className="text-[10px] uppercase tracking-widest text-brand-300">Admin panel</p></div>
      </Link>
      <nav className="mt-8 flex flex-1 flex-col gap-1">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
                   className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-white/10 text-white' : 'text-brand-200 hover:bg-white/5 hover:text-white'}`}>
            <Icon className="h-[18px] w-[18px]" />{label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 pt-4">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-brand-200 hover:text-white"><ExternalLink className="h-4 w-4" />View store</a>
        <button onClick={() => { logout(); navigate('/admin/login'); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-brand-200 hover:text-white"><LogOut className="h-4 w-4" />Log out</button>
        <div className="mt-2 rounded-xl bg-white/5 px-3 py-2">
          <p className="truncate text-sm font-semibold text-white">{admin.name}</p>
          <p className="truncate text-xs text-brand-300">{admin.email}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f6f3]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-brand-950 p-4 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-brand-950 p-4">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-900/5 bg-white/90 px-4 backdrop-blur sm:px-6 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-brand-50" aria-label="Open admin menu">{open ? <X /> : <Menu />}</button>
          <p className="font-display font-semibold">Admin panel</p>
        </header>
        <main className="p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
