import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, Trash2, User } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFetch, useDocumentTitle } from '../../hooks/useFetch';
import { Field, PageHeader, Spinner } from '../../components/ui';
import { PasswordInput, PasswordStrength } from '../Auth';
import { formatDate } from '../../utils/format';

export function AccountLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const link = ({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold ${isActive ? 'bg-brand-700 text-white' : 'text-ink-700 hover:bg-brand-50'}`;
  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="Manage your profile, addresses and orders." crumbs={[{ label: 'My account' }]} />
      <div className="container-page grid gap-8 py-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <nav className="card flex gap-1 overflow-x-auto p-2 lg:flex-col">
            <NavLink to="/account" end className={link}><User className="h-4 w-4" />Profile</NavLink>
            <NavLink to="/account/orders" className={link}><Package className="h-4 w-4" />My orders</NavLink>
            <NavLink to="/wishlist" className={link}><Heart className="h-4 w-4" />Wishlist</NavLink>
            <button onClick={() => { logout(); navigate('/'); }} className="flex items-center gap-3 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">
              <LogOut className="h-4 w-4" />Log out
            </button>
          </nav>
        </aside>
        <div><Outlet /></div>
      </div>
    </>
  );
}

function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (form.name.trim().length < 2) v.name = 'Enter your full name';
    if (form.phone && !/^(\+92|0)3\d{9}$/.test(form.phone)) v.phone = 'Enter a valid mobile number, e.g. 03001234567';
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try { setUser(await api.put('/auth/me', form)); toast('Profile updated'); } catch (err) { setErrors(err.errors); toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <h2 className="font-display text-xl font-semibold">Personal information</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errors.name} htmlFor="pname"><input id="pname" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Phone" error={errors.phone} htmlFor="pphone"><input id="pphone" className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} placeholder="03001234567" onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <Field label="Email" hint="Email can’t be changed" htmlFor="pemail"><input id="pemail" className="input bg-cream-100" value={user.email} disabled /></Field>
        <Field label="Member since" htmlFor="psince"><input id="psince" className="input bg-cream-100" value={formatDate(user.created_at)} disabled /></Field>
      </div>
      <button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save changes</button>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!form.currentPassword) v.currentPassword = 'Enter your current password';
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/.test(form.newPassword)) v.newPassword = 'Use 8+ characters with uppercase, lowercase and a number';
    if (form.confirm !== form.newPassword) v.confirm = 'Passwords do not match';
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      await api.put('/auth/me/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast('Password changed'); setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) { setErrors({ ...err.errors, currentPassword: err.status === 400 ? err.message : undefined }); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <h2 className="font-display text-xl font-semibold">Change password</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password" error={errors.currentPassword} htmlFor="cp"><PasswordInput id="cp" autoComplete="current-password" value={form.currentPassword} error={errors.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></Field>
        <Field label="New password" error={errors.newPassword} htmlFor="np"><PasswordInput id="np" autoComplete="new-password" value={form.newPassword} error={errors.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></Field>
        <Field label="Confirm new password" error={errors.confirm} htmlFor="cnp"><PasswordInput id="cnp" autoComplete="new-password" value={form.confirm} error={errors.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></Field>
      </div>
      <PasswordStrength value={form.newPassword} />
      <button className="btn-outline" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Update password</button>
    </form>
  );
}

function Addresses() {
  const toast = useToast();
  const { data, loading, reload } = useFetch(() => api.get('/auth/me/addresses'), []);
  const remove = async (id) => {
    try { await api.del(`/auth/me/addresses/${id}`); toast('Address removed'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div className="card p-6">
      <h2 className="mb-4 font-display text-xl font-semibold">Saved addresses</h2>
      {loading ? <Spinner /> : data?.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((a) => (
            <div key={a.id} className="flex gap-3 rounded-xl border border-ink-900/10 p-4 text-sm">
              <MapPin className="h-5 w-5 shrink-0 text-brand-600" />
              <div className="flex-1"><p className="font-semibold">{a.label}{a.is_default && <span className="chip ml-2 bg-brand-100 text-brand-800">Default</span>}</p>
                <p className="text-ink-500">{a.full_name} · {a.phone}</p><p className="text-ink-500">{a.address}, {a.city}</p></div>
              <button onClick={() => remove(a.id)} aria-label="Delete address" className="self-start text-ink-300 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      ) : <p className="text-sm text-ink-500">No saved addresses yet. Addresses you save at checkout appear here. <Link to="/shop" className="text-brand-700 underline">Start shopping</Link></p>}
    </div>
  );
}

export default function Profile() {
  useDocumentTitle('My profile');
  return <div className="space-y-6"><ProfileForm /><Addresses /><PasswordForm /></div>;
}
