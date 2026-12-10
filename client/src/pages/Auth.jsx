import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useFetch';
import { Field, SmartImage, Spinner } from '../components/ui';
import { IMAGES } from '../utils/images';

const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;

export function PasswordInput({ id, value, onChange, error, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className={`input pr-11 ${error ? 'input-error' : ''}`} value={value} onChange={onChange} autoComplete={autoComplete} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500" aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function PasswordStrength({ value }) {
  const checks = [[value.length >= 8, '8+ characters'], [/[A-Z]/.test(value), 'Uppercase'], [/[a-z]/.test(value), 'Lowercase'], [/\d/.test(value), 'Number']];
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {checks.map(([ok, l]) => <li key={l} className={`chip ${ok ? 'bg-brand-100 text-brand-800' : 'bg-cream-200 text-ink-500'}`}>{ok ? '✓' : '·'} {l}</li>)}
    </ul>
  );
}

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="container-page grid min-h-[calc(100vh-200px)] items-center gap-10 py-10 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <span className="chip mb-4 bg-brand-50 text-brand-700"><Leaf className="h-3.5 w-3.5" />Grocery Fresh Mart</span>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-ink-500">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
      <SmartImage src={IMAGES.shopper} alt="Shopper with a grocery cart" className="hidden aspect-[4/5] rounded-[2rem] shadow-lift lg:block" />
    </div>
  );
}

export function Login() {
  useDocumentTitle('Login');
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) v.email = 'Enter a valid email address';
    if (!form.password) v.password = 'Password is required';
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast(`Welcome back, ${u.name.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ ...err.errors, form: err.message });
    } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to track orders, save favourites and check out faster.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{errors.form}</p>}
        <Field label="Email" error={errors.email} htmlFor="email">
          <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" error={errors.password} htmlFor="password">
          <PasswordInput id="password" autoComplete="current-password" value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Log in</button>
        <p className="text-center text-sm text-ink-500">New to Grocery Fresh Mart? <Link to="/register" state={{ from }} className="font-semibold text-brand-700 hover:underline">Create an account</Link></p>
      </form>
    </AuthShell>
  );
}

export function Register() {
  useDocumentTitle('Create account');
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from} replace />;
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (form.name.trim().length < 2) v.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) v.email = 'Enter a valid email address';
    if (form.phone && !/^(\+92|0)3\d{9}$/.test(form.phone)) v.phone = 'Enter a valid mobile number, e.g. 03001234567';
    if (!PASSWORD.test(form.password)) v.password = 'Use 8+ characters with uppercase, lowercase and a number';
    if (form.confirm !== form.password) v.confirm = 'Passwords do not match';
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      toast('Account created — welcome to Grocery Fresh Mart!');
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ ...err.errors, form: err.message });
    } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Sign up in seconds and get fresh groceries delivered to your door.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{errors.form}</p>}
        <Field label="Full name" error={errors.name} htmlFor="name"><input id="name" autoComplete="name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email} htmlFor="email"><input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={set('email')} /></Field>
          <Field label="Phone (optional)" error={errors.phone} htmlFor="phone"><input id="phone" autoComplete="tel" placeholder="03001234567" className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={set('phone')} /></Field>
        </div>
        <Field label="Password" error={errors.password} htmlFor="password">
          <PasswordInput id="password" autoComplete="new-password" value={form.password} error={errors.password} onChange={set('password')} />
          <PasswordStrength value={form.password} />
        </Field>
        <Field label="Confirm password" error={errors.confirm} htmlFor="confirm">
          <PasswordInput id="confirm" autoComplete="new-password" value={form.confirm} error={errors.confirm} onChange={set('confirm')} />
        </Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Create account</button>
        <p className="text-center text-sm text-ink-500">Already have an account? <Link to="/login" state={{ from }} className="font-semibold text-brand-700 hover:underline">Log in</Link></p>
      </form>
    </AuthShell>
  );
}
