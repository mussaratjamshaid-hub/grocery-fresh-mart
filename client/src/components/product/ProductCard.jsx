import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Check } from 'lucide-react';
import { SmartImage, Spinner, Stars } from '../ui';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { discountPercent, effectivePrice, formatPrice } from '../../utils/format';

export default function ProductCard({ product }) {
  const { addItem, busyId, quantityOf } = useCart();
  const { ids, toggle } = useWishlist();
  const saved = ids.has(product.id);
  const off = discountPercent(product);
  const out = product.stock < 1;
  const inCart = quantityOf(product.id);

  return (
    <article className="group card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <SmartImage src={product.image_url} alt={product.name} className="aspect-[4/3]"
                      imgClassName="transition duration-500 group-hover:scale-105" />
        </Link>
        <div className="absolute left-3 top-3 flex flex-col gap-1">
          {off > 0 && <span className="chip bg-citrus-400 text-ink-900">-{off}%</span>}
          {out && <span className="chip bg-ink-900 text-white">Sold out</span>}
          {!out && product.stock <= 10 && <span className="chip bg-white/90 text-red-600">Only {product.stock} left</span>}
        </div>
        <button onClick={() => toggle(product)} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={saved}
                className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110">
          <Heart className={`h-[18px] w-[18px] ${saved ? 'fill-red-500 text-red-500' : 'text-ink-700'}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">{product.category_name}</p>
        <Link to={`/product/${product.slug}`} className="line-clamp-2 font-semibold leading-snug text-ink-900 hover:text-brand-700">
          {product.name}
        </Link>
        <p className="text-xs text-ink-500">{product.unit}</p>
        <Stars value={product.rating} count={product.review_count} size="h-3.5 w-3.5" />
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p className="text-lg font-bold text-ink-900">{formatPrice(effectivePrice(product))}</p>
            {off > 0 && <p className="text-xs text-ink-500 line-through">{formatPrice(product.price)}</p>}
          </div>
          <button onClick={() => addItem(product)} disabled={out || busyId === product.id}
                  aria-label={`Add ${product.name} to cart`}
                  className={`flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50
                    ${inCart ? 'bg-brand-100 text-brand-800 hover:bg-brand-200' : 'bg-brand-700 text-white hover:bg-brand-800'}`}>
            {busyId === product.id ? <Spinner className="h-4 w-4" /> : inCart ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            <span>{inCart ? `In cart (${inCart})` : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, loading, cols = 'lg:grid-cols-4', skeletons = 8 }) {
  const grid = `grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 ${cols}`;
  if (loading) {
    return (
      <div className={grid}>
        {Array.from({ length: skeletons }).map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="aspect-[4/3] animate-pulse bg-cream-200" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-1/3 animate-pulse rounded bg-cream-200" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-cream-200" />
              <div className="h-6 w-1/2 animate-pulse rounded bg-cream-200" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return <div className={grid}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>;
}
