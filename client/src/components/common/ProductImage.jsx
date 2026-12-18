import { useEffect, useState } from 'react';
import { Smartphone, Laptop, Headphones, Watch, Tv, ShoppingBasket, Package } from 'lucide-react';

const CategoryIcon = ({ slug, className = 'h-12 w-12 text-slate-400' }) => {
  switch (slug) {
    case 'smartphones':
      return <Smartphone className={className} />;
    case 'laptops':
    case 'tablets':
    case 'monitors':
      return <Laptop className={className} />;
    case 'headphones':
    case 'earbuds':
      return <Headphones className={className} />;
    case 'smartwatches':
      return <Watch className={className} />;
    case 'tvs':
      return <Tv className={className} />;
    case 'groceries':
    case 'fruits':
    case 'vegetables':
      return <ShoppingBasket className={className} />;
    default:
      return <Package className={className} />;
  }
};

export const ProductImage = ({ src, alt, categorySlug, className = 'h-40 w-full' }) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    setLoaded(false);
    setError(false);
  }, [src]);
  const validSrc = Boolean(src && /^https?:\/\//i.test(src) && !error);

  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-800/70 rounded-md ${className}`}>
      {validSrc ? (
        <>
          {!loaded && <div className="absolute inset-0 bg-slate-200 dark:bg-slate-800 animate-pulse" />}
          <img
            src={src}
            alt={alt || 'Product image'}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setError(true)}
            className={`h-full w-full object-contain p-3 transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          />
        </>
      ) : (
        <CategoryIcon slug={categorySlug} className="h-12 w-12 text-slate-400 dark:text-slate-500" />
      )}
    </div>
  );
};
