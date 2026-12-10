import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../api/client';
import { useFetch, useDocumentTitle } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { ErrorState, Field, PageLoader, SmartImage, Spinner } from '../../components/ui';
import { AdminPage } from './AdminLayout';

const EMPTY = { name: '', description: '', imageUrl: '', sortOrder: 0 };

export default function AdminCategories() {
  useDocumentTitle('Manage categories');
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/categories', { auth: 'admin' }), []);
  const [editing, setEditing] = useState(null); // null | 'new' | category
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const open = (c) => {
    setEditing(c || 'new');
    setErrors({});
    setForm(c ? { name: c.name, description: c.description || '', imageUrl: c.image_url || '', sortOrder: c.sort_order } : { ...EMPTY, sortOrder: (data?.length || 0) + 1 });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setErrors({ name: 'Name must be at least 2 characters' });
    if (form.imageUrl && !/^https?:\/\/\S+$/.test(form.imageUrl)) return setErrors({ imageUrl: 'Enter a valid image URL' });
    setBusy(true);
    try {
      const body = { ...form, sortOrder: Number(form.sortOrder) || 0 };
      if (editing === 'new') await api.post('/admin/categories', body, { auth: 'admin' }); else await api.put(`/admin/categories/${editing.id}`, body, { auth: 'admin' });
      toast(editing === 'new' ? 'Category created' : 'Category updated');
      setEditing(null); reload();
    } catch (err) { setErrors({ ...err.errors, form: err.message }); } finally { setBusy(false); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete category “${c.name}”?`)) return;
    try { await api.del(`/admin/categories/${c.id}`, { auth: 'admin' }); toast('Category deleted'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <AdminPage title="Categories" subtitle={`${data.length} categories`} actions={<button className="btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" />Add category</button>}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((c) => (
          <div key={c.id} className="card flex items-center gap-4 p-4">
            <SmartImage src={c.image_url} alt={c.name} className="h-16 w-16 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name}</p>
              <p className="text-xs text-ink-500">{c.product_count} products · order {c.sort_order}</p>
            </div>
            <button onClick={() => open(c)} className="rounded-lg p-2 text-ink-500 hover:bg-brand-50 hover:text-brand-700" aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></button>
            <button onClick={() => remove(c)} className="rounded-lg p-2 text-ink-500 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink-900/40" onClick={() => setEditing(null)} />
          <form onSubmit={submit} noValidate className="relative w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-lift">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{editing === 'new' ? 'New category' : 'Edit category'}</h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="rounded-full p-1 hover:bg-brand-50"><X className="h-5 w-5" /></button>
            </div>
            {errors.form && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{errors.form}</p>}
            <Field label="Name" error={errors.name} htmlFor="cname"><input id="cname" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Description" htmlFor="cdesc"><textarea id="cdesc" rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="Image URL" error={errors.imageUrl} htmlFor="cimg"><input id="cimg" className={`input ${errors.imageUrl ? 'input-error' : ''}`} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://…" /></Field>
            <Field label="Display order" htmlFor="csort"><input id="csort" type="number" min="0" className="input" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} /></Field>
            <button className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save category</button>
          </form>
        </div>
      )}
    </AdminPage>
  );
}
