import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useFetch';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-display text-8xl font-bold text-brand-200">404</p>
      <h1 className="mt-4 font-display text-3xl font-semibold">This aisle doesn’t exist</h1>
      <p className="mt-2 max-w-md text-ink-500">The page you’re looking for may have moved. Let’s get you back to the fresh stuff.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-primary">Go home</Link>
        <Link to="/shop" className="btn-outline">Browse shop</Link>
      </div>
    </div>
  );
}
