import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { api } from '../api/client';
import { useDocumentTitle } from '../hooks/useFetch';
import { Field, PageHeader, Spinner } from '../components/ui';

const INFO = [
  { icon: MapPin, title: 'Visit us', lines: ['Plot 21, Main Boulevard', 'Gulberg III, Lahore, Pakistan'] },
  { icon: Phone, title: 'Call us', lines: ['042-3576-1234', 'WhatsApp: 0300-1234567'], href: 'tel:+924235761234' },
  { icon: Mail, title: 'Email us', lines: ['support@groceryfreshmart.pk', 'orders@groceryfreshmart.pk'], href: 'mailto:support@groceryfreshmart.pk' },
  { icon: Clock, title: 'Business hours', lines: ['Mon – Sun: 8:00 AM – 11:00 PM', 'Deliveries: 9:00 AM – 10:00 PM'] },
];

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  useDocumentTitle('Contact Us');
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (form.name.trim().length < 2) v.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) v.email = 'Enter a valid email address';
    if (form.phone && !/^(\+92|0)3\d{9}$/.test(form.phone)) v.phone = 'Enter a valid mobile number, e.g. 03001234567';
    if (form.subject.trim().length < 3) v.subject = 'Subject must be at least 3 characters';
    if (form.message.trim().length < 10) v.message = 'Message must be at least 10 characters';
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const r = await api.post('/contact', form, { auth: null });
      setSent(r.message); setForm(EMPTY);
    } catch (err) { setErrors({ ...err.errors, form: err.message }); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Contact Us" subtitle="Questions about an order, a product or delivery? We’re here to help." crumbs={[{ label: 'Contact' }]} />
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_1.3fr]">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {INFO.map(({ icon: Icon, title, lines, href }) => (
            <div key={title} className="card p-5">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-100 text-brand-700"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-3 font-sans font-bold">{title}</h3>
              {lines.map((l, i) => (
                <p key={l} className="text-sm text-ink-500">{href && i === 0 ? <a href={href} className="hover:text-brand-700">{l}</a> : l}</p>
              ))}
            </div>
          ))}
        </div>

        <div className="card p-6 sm:p-8">
          {sent ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <CheckCircle2 className="h-14 w-14 text-brand-600" />
              <h2 className="font-display text-2xl font-semibold">Message sent</h2>
              <p className="text-ink-500">{sent}</p>
              <button className="btn-outline mt-2" onClick={() => setSent('')}>Send another message</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <h2 className="font-display text-2xl font-semibold">Send us a message</h2>
              {errors.form && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors.form}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Your name" error={errors.name} htmlFor="cname"><input id="cname" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} /></Field>
                <Field label="Email" error={errors.email} htmlFor="cemail"><input id="cemail" type="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={set('email')} /></Field>
                <Field label="Phone (optional)" error={errors.phone} htmlFor="cphone"><input id="cphone" className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={set('phone')} placeholder="03001234567" /></Field>
                <Field label="Subject" error={errors.subject} htmlFor="csubject"><input id="csubject" className={`input ${errors.subject ? 'input-error' : ''}`} value={form.subject} onChange={set('subject')} /></Field>
              </div>
              <Field label="Message" error={errors.message} htmlFor="cmessage">
                <textarea id="cmessage" rows={5} className={`input ${errors.message ? 'input-error' : ''}`} value={form.message} onChange={set('message')} maxLength={2000} />
              </Field>
              <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}Send message</button>
              <p className="text-xs text-ink-500">Tracking an order? <Link to="/account/orders" className="text-brand-700 underline">View your orders</Link></p>
            </form>
          )}
        </div>
      </div>

      <section className="container-page" aria-label="Map">
        <div className="overflow-hidden rounded-[2rem] shadow-card">
          <iframe title="Grocery Fresh Mart location on Google Maps" className="h-[380px] w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                  src="https://maps.google.com/maps?q=Main%20Boulevard%20Gulberg%20III%20Lahore&z=14&output=embed" />
        </div>
      </section>
    </>
  );
}
