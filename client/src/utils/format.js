const pkr = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });

export const formatPrice = (n) => `Rs. ${pkr.format(Math.round(Number(n) || 0))}`;

export const formatDate = (d, withTime = false) =>
  new Date(d).toLocaleDateString('en-PK', {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });

export const effectivePrice = (p) => (p.discount_price != null ? Number(p.discount_price) : Number(p.price));

export const discountPercent = (p) =>
  p.discount_price != null ? Math.round(((p.price - p.discount_price) / p.price) * 100) : 0;

export const STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-800',
  Confirmed: 'bg-sky-100 text-sky-800',
  Processing: 'bg-indigo-100 text-indigo-800',
  Shipped: 'bg-violet-100 text-violet-800',
  Delivered: 'bg-brand-100 text-brand-800',
  Cancelled: 'bg-red-100 text-red-700',
};

export const ORDER_FLOW = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
