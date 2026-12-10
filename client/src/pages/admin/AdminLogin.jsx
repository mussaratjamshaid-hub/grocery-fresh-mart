import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useDocumentTitle } from '../../hooks/useFetch';
import { Field, Spinner } from '../../components/ui';
import { PasswordInput } from '../Auth';

export default function AdminLogin() {
  useDocumentTitle('Admin login');
  const { admin, login } = useAdminAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/admin';
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (admin) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return setError('Enter your admin email and password');
    setBusy(true); setError('');
    try { await login(form.email, form.password); navigate(from, { replace: true }); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-8 shadow-lift" noValidate>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-100 text-brand-700"><ShieldCheck className="h-6 w-6" /></span>
        <div>
          <h1 className="font-display text-2xl font-semibold">Admin sign in</h1>
          <p className="text-sm text-ink-500">Grocery Fresh Mart management panel</p>
        </div>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <Field label="Email" htmlFor="aemail"><input id="aemail" type="email" autoComplete="username" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Password" htmlFor="apass"><PasswordInput id="apass" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Sign in</button>
        <Link to="/" className="block text-center text-sm text-ink-500 hover:text-brand-700">← Back to store</Link>
      </form>
    </div>
  );
}
