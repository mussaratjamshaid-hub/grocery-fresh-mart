import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useDocumentTitle } from '../hooks/useFetch';
import { ProductGrid } from '../components/product/ProductCard';
import { EmptyState, PageHeader } from '../components/ui';

export default function Wishlist() {
  useDocumentTitle('Wishlist');
  const { items, loading } = useWishlist();
  return (
    <>
      <PageHeader title="My Wishlist" subtitle="Your saved favourites, ready when you are." crumbs={[{ label: 'Wishlist' }]} />
      <div className="container-page py-8">
        {!loading && items.length === 0
          ? <EmptyState icon={Heart} title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Link to="/shop" className="btn-primary">Discover products</Link>} />
          : <ProductGrid products={items} loading={loading} skeletons={4} />}
      </div>
    </>
  );
}
