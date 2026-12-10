import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Leaf, Loader2, Minus, Plus, Star, AlertCircle } from 'lucide-react';
import { STATUS_STYLES } from '../../utils/format';

/** Image that never shows a broken icon: falls back to a branded tile. */
export function SmartImage({ src, alt, className = '', imgClassName = '', ...rest }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [roomy, setRoomy] = useState(true);
  const boxRef = useRef(null);
  useLayoutEffect(() => { if (boxRef.current) setRoomy(boxRef.current.offsetWidth >= 96); }, [failed]);
  return (
    <div ref={boxRef} className={`relative overflow-hidden bg-cream-100 ${className}`}>
      {!failed && src ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
             className={`h-full w-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
             {...rest} />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-brand-50 to-cream-200 text-brand-700">
          <Leaf className={roomy ? 'h-8 w-8' : 'h-5 w-5'} />
          {roomy && <span className="line-clamp-2 px-2 text-center text-xs font-medium">{alt}</span>}
        </div>
      )}
      {!loaded && !failed && src && <div className="absolute inset-0 animate-pulse bg-cream-200/60" />}
    </div>
  );
}

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin ${className}`} />;

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ink-500">
      <Spinner className="h-8 w-8 text-brand-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="card mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
      <AlertCircle className="h-10 w-10 text-red-500" />
      <p className="text-ink-700">{message}</p>
      {onRetry && <button className="btn-outline" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-brand-700/20 bg-white/60 px-6 py-14 text-center">
      {Icon && <div className="rounded-full bg-brand-50 p-4 text-brand-600"><Icon className="h-8 w-8" /></div>}
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      {text && <p className="max-w-sm text-sm text-ink-500">{text}</p>}
      {action}
    </div>
  );
}

export function Stars({ value = 0, size = 'h-4 w-4', showValue = false, count }) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex" aria-label={`Rated ${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={`${size} ${i <= Math.round(value) ? 'fill-citrus-400 text-citrus-400' : 'fill-ink-300/30 text-ink-300/50'}`} />
        ))}
      </div>
      {showValue && <span className="text-xs font-semibold text-ink-700">{Number(value).toFixed(1)}</span>}
      {count != null && <span className="text-xs text-ink-500">({count})</span>}
    </div>
  );
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, disabled, size = 'md' }) {
  const s = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  return (
    <div className="inline-flex items-center rounded-full border border-ink-900/10 bg-white">
      <button type="button" aria-label="Decrease quantity" className={`${s} grid place-items-center rounded-full text-ink-700 hover:bg-brand-50 disabled:opacity-40`}
              disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
        <Minus className="h-4 w-4" />
      </button>
      <span className="min-w-[2rem] text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label="Increase quantity" className={`${s} grid place-items-center rounded-full text-ink-700 hover:bg-brand-50 disabled:opacity-40`}
              disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="mt-10 flex items-center justify-center gap-1" aria-label="Pagination">
      <button className="btn-ghost px-3" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {nums.map((n, i) => (
        <span key={n} className="flex items-center">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-ink-300">…</span>}
          <button onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}
                  className={`h-9 min-w-[2.25rem] rounded-full px-2 text-sm font-semibold ${n === page ? 'bg-brand-700 text-white' : 'text-ink-700 hover:bg-brand-50'}`}>
            {n}
          </button>
        </span>
      ))}
      <button className="btn-ghost px-3" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

export function StatusBadge({ status }) {
  return <span className={`chip ${STATUS_STYLES[status] || 'bg-ink-300/20 text-ink-700'}`}>{status}</span>;
}

export function PageHeader({ title, subtitle, crumbs = [] }) {
  return (
    <div className="border-b border-ink-900/5 bg-gradient-to-b from-brand-50/70 to-cream-50">
      <div className="container-page py-8 sm:py-10">
        <nav className="mb-2 flex flex-wrap items-center gap-1 text-xs text-ink-500" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-brand-700">Home</Link>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              {c.to ? <Link to={c.to} className="hover:text-brand-700">{c.label}</Link> : <span className="text-ink-700">{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-ink-500">{subtitle}</p>}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div>
      {label && <label htmlFor={htmlFor} className="label">{label}</label>}
      {children}
      {error ? <p className="mt-1 text-xs font-medium text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
      </div>
      {action}
    </div>
  );
}

const social = {
  facebook: 'M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z',
  instagram: 'M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 4c2.2 0 2.4 0 3.3.1 2.2.1 3.2 1.1 3.3 3.3.1.9.1 1.1.1 3.3v2.6c0 2.2 0 2.4-.1 3.3-.1 2.2-1.1 3.2-3.3 3.3-.9.1-1.1.1-3.3.1s-2.4 0-3.3-.1c-2.2-.1-3.2-1.1-3.3-3.3-.1-.9-.1-1.1-.1-3.3v-2.6c0-2.2 0-2.4.1-3.3C5.5 5.2 6.5 4.2 8.7 4.1 9.6 4 9.8 4 12 4z',
  x: 'M17.8 4h2.9l-6.4 7.3L21.8 20h-5.9l-4.6-6-5.3 6H3.1l6.8-7.8L2.7 4h6l4.2 5.5L17.8 4zm-1 14.3h1.6L7.9 5.6H6.2l10.6 12.7z',
  youtube: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z',
};

export function SocialIcon({ name, className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={social[name]} />
    </svg>
  );
}
