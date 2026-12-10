import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SmartImage } from '../ui';

export default function CategoryCard({ category, variant = 'tile' }) {
  if (variant === 'large') {
    return (
      <Link to={`/shop?category=${category.slug}`}
            className="group card relative flex h-56 overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
        <SmartImage src={category.image_url} alt={category.name} className="absolute inset-0"
                    imgClassName="transition duration-700 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/30 to-transparent" />
        <div className="relative mt-auto p-5 text-white">
          <h3 className="font-display text-2xl font-semibold">{category.name}</h3>
          <p className="mt-1 line-clamp-1 text-sm text-white/80">{category.description}</p>
          <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-200">
            {category.product_count} products <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </p>
        </div>
      </Link>
    );
  }
  return (
    <Link to={`/shop?category=${category.slug}`}
          className="group flex flex-col items-center gap-3 rounded-2xl bg-white p-4 text-center shadow-card transition hover:-translate-y-1 hover:shadow-lift">
      <SmartImage src={category.image_url} alt={category.name}
                  className="aspect-square w-full rounded-xl" imgClassName="transition duration-500 group-hover:scale-110" />
      <div>
        <p className="text-sm font-semibold text-ink-900 group-hover:text-brand-700">{category.name}</p>
        <p className="text-xs text-ink-500">{category.product_count} items</p>
      </div>
    </Link>
  );
}
