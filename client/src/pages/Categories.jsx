import { api } from '../api/client';
import { useFetch, useDocumentTitle } from '../hooks/useFetch';
import CategoryCard from '../components/product/CategoryCard';
import { ErrorState, PageHeader } from '../components/ui';

export default function Categories() {
  useDocumentTitle('Categories');
  const { data, loading, error, reload } = useFetch(() => api.get('/categories', { auth: null }), []);
  return (
    <>
      <PageHeader title="Shop by Category" subtitle="Everything your kitchen and home needs, neatly organised into twelve aisles." crumbs={[{ label: 'Categories' }]} />
      <div className="container-page py-10">
        {error ? <ErrorState message={error.message} onRetry={reload} /> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl bg-cream-200" />)
              : data.map((c) => <CategoryCard key={c.id} category={c} variant="large" />)}
          </div>
        )}
      </div>
    </>
  );
}
