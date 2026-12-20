import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, TrendingDown, Smartphone, Laptop, Headphones, Watch, Tv, ShoppingBasket, Package } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';

const CategoryIcon = ({ slug, className = 'h-12 w-12 text-slate-400' }) => {
  switch (slug) {
    case 'smartphones':
      return <Smartphone className={className} />;
    case 'laptops':
      return <Laptop className={className} />;
    case 'headphones':
      return <Headphones className={className} />;
    case 'smartwatches':
      return <Watch className={className} />;
    case 'tvs':
      return <Tv className={className} />;
    case 'groceries':
      return <ShoppingBasket className={className} />;
    default:
      return <Package className={className} />;
  }
};

export const ProductCard = ({ product }) => {
  const { currency, formatPrice, formatOriginalPrice } = useCurrency();
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [product.imageUrl]);
  const bestListing = product.bestListing || (product.listings && product.listings.find((l) => l.price > 0 && l.availability !== 'price_unavailable' && l.availability !== 'out_of_stock')) || null;
  const displayPrice = bestListing ? bestListing.price : product.currentBestPrice;
  const hasValidPrice = displayPrice !== null && displayPrice !== undefined && Number(displayPrice) > 0;
  const verifiedOfferCount =
    product.verifiedOfferCount ??
    (product.listings
      ? product.listings.filter(
          (l) => l.price !== null && l.price > 0 && l.availability !== 'price_unavailable' && l.availability !== 'out_of_stock'
        ).length
      : hasValidPrice
        ? 1
        : 0);
  const originalCurrency = product.currency || 'INR';
  const discount = product.maxDiscount || bestListing?.discount || 0;
  const hasValidImage = Boolean(product.imageUrl && /^https?:\/\//i.test(product.imageUrl) && !imgError);

  return (
    <div className="group flex flex-col justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
      <div>
        <Link
          to={`/products/${product._id}`}
          className="relative h-40 rounded-md bg-slate-100 dark:bg-slate-800/70 flex items-center justify-center mb-3 overflow-hidden"
        >
          {hasValidImage ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-contain p-3"
            />
          ) : (
            <CategoryIcon slug={product.categorySlug} className="h-14 w-14 text-slate-400 dark:text-slate-500" />
          )}
          {discount > 0 && (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
              <TrendingDown className="h-3 w-3" />
              {discount}% off
            </span>
          )}
          {product.isSampleData && (
            <span className="absolute top-2 right-2 rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-200">
              Sample
            </span>
          )}
        </Link>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
          <span className="font-medium uppercase tracking-wide">{product.brand}</span>
          {product.averageRating > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {product.averageRating.toFixed(1)} ({product.reviewCount})
            </span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className="block text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-400 line-clamp-2 mb-2"
        >
          {product.name}
        </Link>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            {hasValidPrice ? (
              <>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {formatPrice(displayPrice, originalCurrency)}
                </div>
                {currency !== originalCurrency && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Original: {formatOriginalPrice(displayPrice, originalCurrency)}
                  </div>
                )}
              </>
            ) : (
              <div className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                Price Unavailable
              </div>
            )}
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {verifiedOfferCount > 0
                ? `${verifiedOfferCount} verified offer${verifiedOfferCount > 1 ? 's' : ''}`
                : 'No verified offers'}
            </div>
          </div>
          {bestListing && hasValidPrice && (
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
              {bestListing.storeName}
            </span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className="mt-3 block w-full text-center rounded-md bg-slate-900 dark:bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors"
        >
          Compare Prices
        </Link>
      </div>
    </div>
  );
};
