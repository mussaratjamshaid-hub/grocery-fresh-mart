import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, SearchX } from 'lucide-react';
import { api } from '../api/client';
import { useFetch, useDocumentTitle } from '../hooks/useFetch';
import { ProductGrid } from '../components/product/ProductCard';
import { EmptyState, ErrorState, PageHeader, Pagination } from '../components/ui';

const SORTS = [
  ['newest', 'Newest first'],
  ['best_selling', 'Best selling'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Top rated'],
  ['discount', 'Biggest discount'],
  ['name', 'Name A–Z'],
];

function Filters({ categories, params, set, onSaleLocked }) {
  const [min, setMin] = useState(params.get('minPrice') || '');
  const [max, setMax] = useState(params.get('maxPrice') || '');
  const active = params.get('category') || '';
  return (
    <div className="space-y-7">
      <div>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-ink-700">Categories</h3>
        <ul className="space-y-1">
          <li>
            <button onClick={() => set({ category: null })}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${!active ? 'bg-brand-50 font-semibold text-brand-700' : 'hover:bg-cream-100'}`}>
              All products
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button onClick={() => set({ category: c.slug })}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${active === c.slug ? 'bg-brand-50 font-semibold text-brand-700' : 'hover:bg-cream-100'}`}>
                {c.name}<span className="text-xs text-ink-500">{c.product_count}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-ink-700">Price (Rs.)</h3>
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); set({ minPrice: min || null, maxPrice: max || null }); }}>
          <input className="input px-3" type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minimum price" />
          <span className="text-ink-300">–</span>
          <input className="input px-3" type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} aria-label="Maximum price" />
          <button className="btn-primary px-3">Go</button>
        </form>
      </div>
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-ink-700">Availability</h3>
        {!onSaleLocked && (
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={params.get('onSale') === 'true'}
                   onChange={(e) => set({ onSale: e.target.checked ? 'true' : null })} />
            On sale
          </label>
        )}
        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={params.get('inStock') === 'true'}
                 onChange={(e) => set({ inStock: e.target.checked ? 'true' : null })} />
          In stock only
        </label>
      </div>
    </div>
  );
}

export default function Shop({ offers = false }) {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const cats = useFetch(() => api.get('/categories', { auth: null }), []);
  const key = params.toString();
  const query = Object.fromEntries(params);
  const page = Number(query.page) || 1;
  const { data, loading, error, reload } = useFetch(
    () => api.get('/products', { auth: null, params: { ...query, limit: 12, ...(offers ? { onSale: true, sort: query.sort || 'discount' } : {}) } }),
    [key, offers],
  );

  const set = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v == null || v === '' ? next.delete(k) : next.set(k, v)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
    setShowFilters(false);
  };

  const category = cats.data?.find((c) => c.slug === query.category);
  const title = offers ? 'Today’s Special Offers' : query.q ? `Results for “${query.q}”` : category?.name || 'Shop All Groceries';
  useDocumentTitle(title);
  const chips = [
    query.q && ['q', `Search: ${query.q}`],
    category && ['category', category.name],
    query.minPrice && ['minPrice', `Min Rs. ${query.minPrice}`],
    query.maxPrice && ['maxPrice', `Max Rs. ${query.maxPrice}`],
    query.onSale && !offers && ['onSale', 'On sale'],
    query.inStock && ['inStock', 'In stock'],
  ].filter(Boolean);

  return (
    <>
      <PageHeader title={title}
                  subtitle={offers ? 'Discounted prices on fresh produce, pantry staples and household favourites — while stocks last.' : category?.description || 'Browse our full range of fresh groceries and household essentials.'}
                  crumbs={[{ label: offers ? 'Offers' : 'Shop', to: category ? '/shop' : undefined }, ...(category ? [{ label: category.name }] : [])]} />
      <div className="container-page grid gap-8 py-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          {cats.data && <Filters categories={cats.data} params={params} set={set} onSaleLocked={offers} />}
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button className="btn-outline lg:hidden" onClick={() => setShowFilters(true)}><SlidersHorizontal className="h-4 w-4" />Filters</button>
            <p className="text-sm text-ink-500">{loading ? 'Loading…' : `${data?.total ?? 0} products`}</p>
            <label className="ml-auto flex items-center gap-2 text-sm">
              <span className="hidden text-ink-500 sm:inline">Sort by</span>
              <select className="input w-auto py-2 pr-8" value={query.sort || (offers ? 'discount' : 'newest')} onChange={(e) => set({ sort: e.target.value })}>
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
          {chips.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {chips.map(([k, label]) => (
                <button key={k} onClick={() => set({ [k]: null })} className="chip bg-brand-50 py-1.5 text-brand-800 hover:bg-brand-100">
                  {label}<X className="h-3.5 w-3.5" />
                </button>
              ))}
              <button onClick={() => setParams({})} className="text-xs font-semibold text-ink-500 underline">Clear all</button>
            </div>
          )}

          {error ? <ErrorState message={error.message} onRetry={reload} />
            : !loading && data?.items.length === 0 ? (
              <EmptyState icon={SearchX} title="No products found" text="Try a different search term or remove some filters."
                          action={<button className="btn-primary" onClick={() => setParams({})}>Clear filters</button>} />
            ) : (
              <>
                <ProductGrid products={data?.items || []} loading={loading} cols="lg:grid-cols-3 xl:grid-cols-4" skeletons={12} />
                {data && <Pagination page={page} pages={data.pages} onChange={(p) => { set({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
              </>
            )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink-900/40" onClick={() => setShowFilters(false)} />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85%] overflow-y-auto bg-white p-5">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Filters</h2>
              <button onClick={() => setShowFilters(false)} className="rounded-full p-2 hover:bg-brand-50" aria-label="Close filters"><X className="h-5 w-5" /></button>
            </div>
            {cats.data && <Filters categories={cats.data} params={params} set={set} onSaleLocked={offers} />}
          </div>
        </div>
      )}
    </>
  );
}
