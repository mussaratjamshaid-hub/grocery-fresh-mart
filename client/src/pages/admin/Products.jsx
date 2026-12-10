import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2, Save, Boxes } from 'lucide-react';
import { api } from '../../api/client';
import { useFetch, useDocumentTitle } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, Field, PageLoader, Pagination, SmartImage, Spinner } from '../../components/ui';
import { formatPrice } from '../../utils/format';
import { AdminPage } from './AdminLayout';

function StockCell({ product, onSaved }) {
  const toast = useToast();
  const [value, setValue] = useState(product.stock);
  const [busy, setBusy] = useState(false);
  useEffect(() => setValue(product.stock), [product.stock]);
  const dirty = Number(value) !== product.stock;
  const save = async () => {
    setBusy(true);
    try { await api.patch(`/admin/products/${product.id}/stock`, { stock: Number(value) }, { auth: 'admin' }); toast(`Stock updated for ${product.name}`); onSaved(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-1">
      <input type="number" min="0" value={value} onChange={(e) => setValue(e.target.value)} aria-label={`Stock for ${product.name}`}
             className={`input w-20 px-2 py-1.5 ${product.stock === 0 ? 'border-red-300 text-red-700' : product.stock <= 20 ? 'border-amber-300' : ''}`} />
      {dirty && <button onClick={save} disabled={busy || value === '' || Number(value) < 0} className="rounded-lg bg-brand-700 p-1.5 text-white" aria-label="Save stock">
        {busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}</button>}
    </div>
  );
}

export default function AdminProducts() {
  useDocumentTitle('Manage products');
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const cats = useFetch(() => api.get('/admin/categories', { auth: 'admin' }), []);
  const query = Object.fromEntries(params);
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/products', { auth: 'admin', params: query }), [params.toString()]);
  const set = (k, v) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setParams(n); };

  const remove = async (p) => {
    if (!window.confirm(`Delete “${p.name}”? This cannot be undone. Past orders keep their record of this item.`)) return;
    try { await api.del(`/admin/products/${p.id}`, { auth: 'admin' }); toast('Product deleted'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <AdminPage title="Products" subtitle={data ? `${data.total} products in catalogue` : ' '}
               actions={<Link to="/admin/products/new" className="btn-primary"><Plus className="h-4 w-4" />Add product</Link>}>
      <div className="card flex flex-wrap gap-3 p-4">
        <form onSubmit={(e) => { e.preventDefault(); set('q', q.trim()); }} className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input className="input pl-9" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        </form>
        <select className="input w-auto" value={query.category || ''} onChange={(e) => set('category', e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {(cats.data || []).map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="input w-auto" value={query.sort || 'newest'} onChange={(e) => set('sort', e.target.value)} aria-label="Sort">
          <option value="newest">Newest</option><option value="name">Name</option><option value="price_asc">Price ↑</option><option value="price_desc">Price ↓</option><option value="best_selling">Best selling</option>
        </select>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <PageLoader /> : data.items.length === 0 ? (
        <EmptyState icon={Boxes} title="No products found" action={<Link to="/admin/products/new" className="btn-primary">Add a product</Link>} />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Sold</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-900/5">
                {data.items.map((p) => (
                  <tr key={p.id} className="hover:bg-brand-50/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SmartImage src={p.image_url} alt={p.name} className="h-11 w-11 shrink-0 rounded-lg" />
                        <div><p className="font-semibold">{p.name}</p><p className="text-xs text-ink-500">{p.unit}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-700">{p.category_name}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-semibold">{formatPrice(p.discount_price ?? p.price)}</p>
                      {p.discount_price != null && <p className="text-xs text-ink-500 line-through">{formatPrice(p.price)}</p>}
                    </td>
                    <td className="px-4 py-3"><StockCell product={p} onSaved={reload} /></td>
                    <td className="px-4 py-3 tabular-nums">{p.sold}</td>
                    <td className="px-4 py-3">
                      <span className={`chip ${p.is_active ? 'bg-brand-100 text-brand-800' : 'bg-ink-300/20 text-ink-500'}`}>{p.is_active ? 'Active' : 'Hidden'}</span>
                      {p.is_featured && <span className="chip ml-1 bg-citrus-400/30 text-citrus-600">Featured</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link to={`/admin/products/${p.id}/edit`} className="rounded-lg p-2 text-ink-500 hover:bg-brand-50 hover:text-brand-700" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></Link>
                        <button onClick={() => remove(p)} className="rounded-lg p-2 text-ink-500 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => set('page', p)} />
        </>
      )}
    </AdminPage>
  );
}

const EMPTY = { name: '', categoryId: '', description: '', details: '', unit: '', price: '', discountPrice: '', stock: '', imageUrl: '', isFeatured: false, isActive: true };

export function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  useDocumentTitle(editing ? 'Edit product' : 'Add product');
  const navigate = useNavigate();
  const toast = useToast();
  const cats = useFetch(() => api.get('/admin/categories', { auth: 'admin' }), []);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(editing);

  useEffect(() => {
    if (!editing) return;
    api.get(`/admin/products/${id}`, { auth: 'admin' }).then((p) => {
      setForm({ name: p.name, categoryId: p.category_id, description: p.description, details: p.details || '', unit: p.unit, price: p.price,
        discountPrice: p.discount_price ?? '', stock: p.stock, imageUrl: p.image_url, isFeatured: p.is_featured, isActive: p.is_active });
    }).catch((e) => { toast(e.message, 'error'); navigate('/admin/products'); }).finally(() => setLoading(false));
  }, [editing, id, navigate, toast]);

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (form.name.trim().length < 2) v.name = 'Enter a product name';
    if (!form.categoryId) v.categoryId = 'Choose a category';
    if (form.description.trim().length < 10) v.description = 'Description must be at least 10 characters';
    if (!form.unit.trim()) v.unit = 'Unit is required, e.g. 1 kg';
    if (!(Number(form.price) > 0)) v.price = 'Price must be greater than 0';
    if (form.discountPrice !== '' && !(Number(form.discountPrice) > 0 && Number(form.discountPrice) < Number(form.price))) v.discountPrice = 'Must be lower than the regular price';
    if (form.stock === '' || Number(form.stock) < 0 || !Number.isInteger(Number(form.stock))) v.stock = 'Stock must be a whole number, 0 or more';
    if (!/^https?:\/\/\S+$/.test(form.imageUrl)) v.imageUrl = 'Enter a valid image URL starting with https://';
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    const body = { ...form, categoryId: Number(form.categoryId), price: Number(form.price), stock: Number(form.stock), discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice) };
    try {
      if (editing) await api.put(`/admin/products/${id}`, body, { auth: 'admin' }); else await api.post('/admin/products', body, { auth: 'admin' });
      toast(editing ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) { setErrors(err.errors || {}); toast(err.message, 'error'); } finally { setBusy(false); }
  };

  if (loading) return <PageLoader />;
  const inp = (k, props = {}) => <input id={k} className={`input ${errors[k] ? 'input-error' : ''}`} value={form[k]} onChange={set(k)} {...props} />;

  return (
    <AdminPage title={editing ? 'Edit product' : 'Add new product'} actions={<Link to="/admin/products" className="btn-ghost">← Back to products</Link>}>
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card space-y-4 p-6">
          <Field label="Product name" error={errors.name} htmlFor="name">{inp('name')}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={errors.categoryId} htmlFor="categoryId">
              <select id="categoryId" className={`input ${errors.categoryId ? 'input-error' : ''}`} value={form.categoryId} onChange={set('categoryId')}>
                <option value="">Select a category</option>
                {(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Unit / pack size" error={errors.unit} htmlFor="unit">{inp('unit', { placeholder: 'e.g. 1 kg, 500 ml, Pack of 6' })}</Field>
          </div>
          <Field label="Short description" error={errors.description} htmlFor="description">
            <textarea id="description" rows={3} className={`input ${errors.description ? 'input-error' : ''}`} value={form.description} onChange={set('description')} />
          </Field>
          <Field label="Product details (origin, storage, usage)" htmlFor="details">
            <textarea id="details" rows={3} className="input" value={form.details} onChange={set('details')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price (Rs.)" error={errors.price} htmlFor="price">{inp('price', { type: 'number', min: 0, step: '0.01' })}</Field>
            <Field label="Discount price (optional)" error={errors.discountPrice} htmlFor="discountPrice">{inp('discountPrice', { type: 'number', min: 0, step: '0.01' })}</Field>
            <Field label="Stock quantity" error={errors.stock} htmlFor="stock">{inp('stock', { type: 'number', min: 0 })}</Field>
          </div>
          <Field label="Image URL" error={errors.imageUrl} hint="Paste a direct image link, e.g. from images.unsplash.com" htmlFor="imageUrl">{inp('imageUrl', { type: 'url', placeholder: 'https://…' })}</Field>
        </div>
        <div className="space-y-4">
          <div className="card p-4">
            <p className="label">Preview</p>
            <SmartImage key={form.imageUrl} src={form.imageUrl} alt={form.name || 'Product image'} className="aspect-square rounded-xl" />
          </div>
          <div className="card space-y-3 p-4">
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.isActive} onChange={set('isActive')} />Visible in store</label>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.isFeatured} onChange={set('isFeatured')} />Featured product</label>
          </div>
          <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{editing ? 'Save changes' : 'Create product'}</button>
        </div>
      </form>
    </AdminPage>
  );
}
