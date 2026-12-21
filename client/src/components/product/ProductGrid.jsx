import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from '../ui/Loading';
import { cn } from '../../lib/utils';

export function ProductGrid({ products = [], loading = false, skeletonCount = 8, className }) {
  if (loading) {
    return (
      <div className={cn('grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4', className)}>
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    );
  }
  return (
    <div className={cn('grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4', className)}>
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}

export default ProductGrid;
