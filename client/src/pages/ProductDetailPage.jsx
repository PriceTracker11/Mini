import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ExternalLink,
  Heart,
  Bell,
  MapPin,
  Star,
  ThumbsUp,
  Flag,
  ShoppingCart,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Tag,
  AlertCircle,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { PriceHistoryChart } from '../components/charts/PriceHistoryChart';
import { ProductCard } from '../components/products/ProductCard';
import { ProductImage } from '../components/common/ProductImage';
import { openValidatedStoreUrl } from '../utils/redirectHelper';
import { ErrorState } from '../components/common/StateViews';

export const ProductDetailPage = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { formatPrice, formatOriginalPrice, currency } = useCurrency();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [pincode, setPincode] = useState('500001');
  const [targetPrice, setTargetPrice] = useState('');
  const [alertCondition, setAlertCondition] = useState('target_reached');
  const [reviewSort, setReviewSort] = useState('recent');
  const [reviewRatingFilter, setReviewRatingFilter] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await api.get(`/products/${id}`);
      return res.data.data;
    },
  });

  const { data: deliveryData } = useQuery({
    queryKey: ['deliveryCompare', id, pincode],
    queryFn: async () => {
      const res = await api.get(`/delivery/compare/${id}?pincode=${encodeURIComponent(pincode)}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

  const { data: lookalikeData } = useQuery({
    queryKey: ['lookalikes', id],
    queryFn: async () => {
      const res = await api.get(`/products/${id}/lookalikes`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

  const { data: reviewSummary } = useQuery({
    queryKey: ['reviewSummary', id],
    queryFn: async () => {
      const res = await api.get(`/reviews/summary/${id}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

  const { data: reviewsList } = useQuery({
    queryKey: ['productReviews', id, reviewSort, reviewRatingFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ sort: reviewSort });
      if (reviewRatingFilter) params.set('rating', reviewRatingFilter);
      const res = await api.get(`/reviews/product/${id}?${params.toString()}`);
      return res.data.data.reviews;
    },
    enabled: Boolean(id),
  });

  const detectLocation = () => {
    if (!navigator.geolocation) {
      addToast('Browser geolocation is not supported. Please enter your PIN code manually.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await api.get(
            `/locations/reverse-geocode?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
          );
          const detectedPin = res.data.data?.pincode;
          if (detectedPin) {
            setPincode(detectedPin);
            addToast(`Detected PIN code ${detectedPin}. Please confirm or edit if needed.`, 'success');
          } else {
            addToast('Could not determine exact PIN code. Please enter it manually.', 'info');
          }
        } catch (_err) {
          addToast('Location lookup unavailable. Enter PIN code manually.', 'error');
        }
      },
      () => {
        addToast('Location permission declined. Enter PIN code manually.', 'info');
      }
    );
  };

  const wishlistMutation = useMutation({
    mutationFn: () =>
      api.post('/wishlist/items', {
        productId: id,
        targetPrice: targetPrice ? Number(targetPrice) : undefined,
        trackingEnabled: true,
      }),
    onSuccess: () => addToast('Saved to wishlist with price tracking enabled.', 'success'),
    onError: (err) => addToast(err.response?.data?.message || 'Sign in to save to wishlist.', 'error'),
  });

  const alertMutation = useMutation({
    mutationFn: () =>
      api.post('/alerts', {
        productId: id,
        condition: alertCondition,
        targetPrice: targetPrice ? Number(targetPrice) : undefined,
        channels: { inApp: true, email: true },
      }),
    onSuccess: () => addToast('Price alert created.', 'success'),
    onError: (err) => addToast(err.response?.data?.message || 'Sign in to create price alerts.', 'error'),
  });

  const cartMutation = useMutation({
    mutationFn: () => api.post('/cart/items', { productId: id, quantity: 1 }),
    onSuccess: () => addToast('Added to Smart Cart Optimizer.', 'success'),
    onError: (err) => addToast(err.response?.data?.message || 'Sign in to add items to cart.', 'error'),
  });

  const submitReviewMutation = useMutation({
    mutationFn: (payload) => api.post('/reviews', { productId: id, ...payload }),
    onSuccess: () => {
      addToast('Review submitted.', 'success');
      setReviewForm({ rating: 5, title: '', comment: '' });
      queryClient.invalidateQueries({ queryKey: ['productReviews', id] });
      queryClient.invalidateQueries({ queryKey: ['reviewSummary', id] });
      queryClient.invalidateQueries({ queryKey: ['product', id] });
    },
    onError: (err) => addToast(err.response?.data?.message || 'Failed to submit review.', 'error'),
  });

  const helpfulMutation = useMutation({
    mutationFn: (reviewId) => api.post(`/reviews/${reviewId}/helpful`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['productReviews', id] }),
    onError: (err) => addToast(err.response?.data?.message || 'Could not record vote.', 'error'),
  });

  const reportMutation = useMutation({
    mutationFn: (reviewId) => api.post(`/reviews/${reviewId}/report`),
    onSuccess: () => addToast('Review reported for moderation.', 'info'),
    onError: (err) => addToast(err.response?.data?.message || 'Sign in to report reviews.', 'error'),
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId) => api.delete(`/reviews/${reviewId}`),
    onSuccess: () => {
      addToast('Review deleted.', 'success');
      queryClient.invalidateQueries({ queryKey: ['productReviews', id] });
      queryClient.invalidateQueries({ queryKey: ['reviewSummary', id] });
    },
  });

  const [refreshSummary, setRefreshSummary] = useState(null);

  const refreshLiveMutation = useMutation({
    mutationFn: () => api.post(`/products/${id}/refresh-live`),
    onSuccess: (res) => {
      const summary = res.data?.data?.offersSummary || [];
      setRefreshSummary(summary);
      const okCount = summary.filter((s) => s.priceStatus === 'verified_live').length;
      const failCount = summary.length - okCount;
      addToast(
        failCount > 0
          ? `Live refresh: ${okCount} retailer(s) updated, ${failCount} unavailable.`
          : 'Live store prices refreshed.',
        failCount > 0 ? 'info' : 'success'
      );
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      queryClient.invalidateQueries({ queryKey: ['delivery', id] });
      queryClient.invalidateQueries({ queryKey: ['priceHistory', id] });
    },
    onError: (err) => addToast(err.response?.data?.message || 'Failed to refresh live prices.', 'error'),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-96 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  if (isError || !data?.product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <ErrorState message="Product could not be loaded." onRetry={refetch} />
      </div>
    );
  }

  const { product, listings, specifications, dealScore, prediction, bestCoupon, bestCouponDiscount } = data;
  const origCurrency = product.currency || 'INR';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Top Product Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex flex-col sm:flex-row gap-5">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              categorySlug={product.categorySlug}
              className="h-44 w-full sm:w-44 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                <span className="font-semibold uppercase text-slate-700 dark:text-slate-300">{product.brand}</span>
                <span>|</span>
                <span>Model: {product.modelNumber}</span>
                {product.isSampleData && (
                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-600 dark:text-slate-300">
                    Sample Catalog Data
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{product.name}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                {product.description}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500">Best Listed Price</div>
              {product.currentBestPrice !== null && product.currentBestPrice !== undefined && product.currentBestPrice > 0 ? (
                <>
                  <div className="text-3xl font-bold text-slate-900 dark:text-white">
                    {formatPrice(product.currentBestPrice, origCurrency)}
                  </div>
                  {currency !== origCurrency && (
                    <div className="text-xs text-slate-500">
                      Original retailer currency: {formatOriginalPrice(product.currentBestPrice, origCurrency)}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                  Price Unavailable
                </div>
              )}
            </div>

            {bestCoupon && bestCouponDiscount > 0 && (
              <div className="rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs">
                <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5" />
                  Best Eligible Coupon: {bestCoupon.code}
                </div>
                <div className="text-emerald-700 dark:text-emerald-400 mt-0.5">
                  Est. effective price: {formatPrice(Math.max(0, product.currentBestPrice - bestCouponDiscount), origCurrency)}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Target Price ({origCurrency})
              </label>
              <input
                type="number"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder={String(Math.round(product.currentBestPrice * 0.9))}
                className="w-32 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Alert Condition
              </label>
              <select
                value={alertCondition}
                onChange={(e) => setAlertCondition(e.target.value)}
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="target_reached">Target Price Reached</option>
                <option value="price_drop">Any Price Drop</option>
                <option value="historical_low">Historical Low</option>
              </select>
            </div>

            <button
              onClick={() => wishlistMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500"
            >
              <Heart className="h-4 w-4" />
              Save to Wishlist
            </button>

            <button
              onClick={() => alertMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
              Set Alert
            </button>

            <button
              onClick={() => cartMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </button>
          </div>
        </div>

        {/* Deal Score & Price Prediction Panel */}
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Smart Deal Score</h2>
              <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {dealScore.score}/100
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Rating: {dealScore.label}
            </div>
            {dealScore.misleadingMrpWarning && (
              <div className="mb-2 flex items-start gap-1.5 rounded bg-amber-50 dark:bg-amber-950/40 p-2 text-xs text-amber-800 dark:text-amber-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>MRP discount may appear inflated compared to historical selling prices.</span>
              </div>
            )}
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
              {dealScore.reasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
            <p className="text-[11px] text-slate-400 mt-3">{dealScore.disclaimer}</p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Price Direction Estimate
            </h2>
            {prediction?.available ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 font-semibold">
                  {prediction.direction === 'downward' ? (
                    <TrendingDown className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <TrendingUp className="h-4 w-4 text-amber-600" />
                  )}
                  <span className="capitalize">Trend: {prediction.direction}</span>
                  <span className="text-slate-500">({prediction.confidence}% confidence)</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{prediction.recommendation}</p>
                <div className="text-slate-500">
                  Expected range: {formatPrice(prediction.expectedRange.low, origCurrency)} to{' '}
                  {formatPrice(prediction.expectedRange.high, origCurrency)}
                </div>
                <p className="text-[11px] text-slate-400">{prediction.disclaimer}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">{prediction?.message}</p>
            )}
          </div>
        </div>
      </div>

      {/* Multi-store Comparison & Location Delivery Intelligence */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Multi-Store Price & Delivery Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Final Price = Product Price + Delivery Charges - Eligible Discounts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="PIN Code"
              className="w-28 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium"
            />
            <button
              type="button"
              onClick={detectLocation}
              className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Detect Location
            </button>
            {!product.isSampleData && (
              <button
                type="button"
                onClick={() => refreshLiveMutation.mutate()}
                disabled={refreshLiveMutation.isPending}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshLiveMutation.isPending ? 'animate-spin' : ''}`} />
                {refreshLiveMutation.isPending ? 'Refreshing...' : 'Refresh Live Prices'}
              </button>
            )}
          </div>
        </div>

        {deliveryData && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {deliveryData.cheapestProduct && (
              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs">
                <div className="text-slate-500">Cheapest Product Price</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {deliveryData.cheapestProduct.storeName}:{' '}
                  {formatPrice(deliveryData.cheapestProduct.productPrice, origCurrency)}
                </div>
              </div>
            )}
            {deliveryData.cheapestFinal && (
              <div className="rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs">
                <div className="text-emerald-700 dark:text-emerald-400">Cheapest Final Price</div>
                <div className="font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">
                  {deliveryData.cheapestFinal.storeName}:{' '}
                  {formatPrice(deliveryData.cheapestFinal.finalPrice, origCurrency)}
                </div>
              </div>
            )}
            {deliveryData.fastestDelivery && (
              <div className="rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-3 text-xs">
                <div className="text-blue-700 dark:text-blue-400">Fastest Delivery</div>
                <div className="font-bold text-blue-900 dark:text-blue-200 mt-0.5">
                  {deliveryData.fastestDelivery.storeName}: {deliveryData.fastestDelivery.estimatedDateText}
                </div>
              </div>
            )}
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs">
              <div className="text-slate-500">Retailer Price Difference</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                {deliveryData.priceDifference !== null && deliveryData.priceDifference !== undefined
                  ? formatPrice(deliveryData.priceDifference, origCurrency)
                  : `${deliveryData.verifiedOfferCount || 0} verified offer`}
              </div>
            </div>
          </div>
        )}

        {refreshSummary && refreshSummary.length > 0 && (
          <div className="mb-4 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-xs space-y-1">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Latest Live Refresh Status
            </div>
            {refreshSummary.map((s, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{s.store}:</span>
                {s.priceStatus === 'verified_live' ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                    Verified {formatPrice(s.price, origCurrency)}
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400">
                    Price Unavailable — {s.statusReason}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 uppercase">
              <tr>
                <th className="py-3 pr-4">Store</th>
                <th className="py-3 pr-4">Availability</th>
                <th className="py-3 pr-4">Price</th>
                <th className="py-3 pr-4">Delivery</th>
                <th className="py-3 pr-4">Discount</th>
                <th className="py-3 pr-4">Final Price</th>
                <th className="py-3 pr-4">Last Updated</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(() => {
                const rows = deliveryData?.estimates || listings;
                const cheapestListingId = deliveryData?.cheapestFinal?.listingId ||
                  rows.find(
                    (r) =>
                      (r.finalPrice ?? r.price) !== null &&
                      (r.finalPrice ?? r.price) > 0 &&
                      r.availability !== 'price_unavailable' &&
                      r.availability !== 'out_of_stock'
                  )?.listingId ||
                  rows.find(
                    (r) =>
                      r.price !== null &&
                      r.price > 0 &&
                      r.availability !== 'price_unavailable' &&
                      r.availability !== 'out_of_stock'
                  )?._id;

                return rows.map((item, idx) => {
                  const listing = listings.find((l) => String(l._id) === String(item.listingId || item._id)) || item;
                  const rawPrice = item.productPrice ?? listing.price;
                  const isUnavailable =
                    rawPrice === null ||
                    rawPrice === undefined ||
                    rawPrice <= 0 ||
                    listing.availability === 'price_unavailable' ||
                    item.availability === 'price_unavailable';
                  const isCheapest =
                    !isUnavailable &&
                    String(item.listingId || listing._id) === String(cheapestListingId);
                  const variant = listing.variant || item.variant || {};
                  const variantLabel = [variant.color, variant.ram, variant.storage].filter(Boolean).join(' • ');

                  return (
                    <tr
                      key={idx}
                      className={isCheapest ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''}
                    >
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 dark:text-white">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{item.storeName}</span>
                          {isCheapest && (
                            <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Cheapest Verified
                            </span>
                          )}
                        </div>
                        {variantLabel && (
                          <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                            {variantLabel}
                          </div>
                        )}
                        {listing.variantNote && (
                          <div className="text-[10px] font-normal text-amber-700 dark:text-amber-400 mt-0.5">
                            {listing.variantNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs">
                        {isUnavailable ? (
                          <div className="space-y-1 max-w-[240px]">
                            <span
                              title={listing.statusReason || 'Live price unavailable from retailer'}
                              className="inline-block rounded bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-300"
                            >
                              Price Unavailable
                            </span>
                            {listing.statusReason && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                                {listing.statusReason}
                              </p>
                            )}
                            {(item.lastVerifiedPrice ?? listing.lastVerifiedPrice) > 0 && (
                              <p className="text-[10px] text-amber-700 dark:text-amber-400">
                                Stale last verified: {formatPrice(item.lastVerifiedPrice ?? listing.lastVerifiedPrice, origCurrency)}
                              </p>
                            )}
                          </div>
                        ) : listing.availability === 'out_of_stock' ? (
                          <span className="inline-block rounded bg-rose-100 dark:bg-rose-900/40 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-300">
                            Out of Stock
                          </span>
                        ) : (
                          <span className="inline-block rounded bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 font-semibold text-emerald-800 dark:text-emerald-300">
                            In Stock
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold">
                        {isUnavailable ? (
                          <span className="text-xs font-medium text-slate-500">Price Unavailable</span>
                        ) : (
                          formatPrice(rawPrice, origCurrency)
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                        {isUnavailable ? (
                          <span>—</span>
                        ) : (
                          <>
                            {item.estimatedDateText || 'Delivery estimate unavailable'}
                            {item.deliveryCharge > 0 && ` (+${formatPrice(item.deliveryCharge, origCurrency)})`}
                          </>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                        {isUnavailable ? (
                          <span>—</span>
                        ) : item.eligibleDiscount > 0 ? (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            -{formatPrice(item.eligibleDiscount, origCurrency)}
                            {item.appliedCouponCode ? ` (${item.appliedCouponCode})` : ''}
                          </span>
                        ) : listing.discount > 0 ? (
                          <span>{listing.discount}% off MRP</span>
                        ) : (
                          <span>No discount</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-emerald-700 dark:text-emerald-400">
                        {isUnavailable ? (
                          <span className="text-xs font-medium text-slate-500">Price Unavailable</span>
                        ) : item.finalPrice !== null && item.finalPrice !== undefined ? (
                          formatPrice(item.finalPrice, origCurrency)
                        ) : (
                          formatPrice(rawPrice, origCurrency)
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500">
                        <div>{listing.lastUpdated ? new Date(listing.lastUpdated).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}</div>
                        <div className="text-[10px] text-slate-400">{listing.dataSource}</div>
                      </td>
                      <td className="py-3.5 text-right">
                        <a
                          href={listing.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.preventDefault();
                            openValidatedStoreUrl(listing, addToast);
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Visit Store
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </section>

      {/* Price History Chart */}
      <PriceHistoryChart productId={id} />

      {/* Specifications */}
      {specifications && Object.keys(specifications).length > 0 && (
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Specifications</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(specifications).map(([key, val]) => (
              <div
                key={key}
                className="flex justify-between gap-4 rounded-md bg-slate-50 dark:bg-slate-800/50 px-4 py-2.5 text-sm"
              >
                <span className="font-medium text-slate-500 dark:text-slate-400">{key}</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 text-right">{val}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Lookalike & Cheaper Alternatives */}
      {lookalikeData?.similarProducts?.length > 0 && (
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Similar Products & Cheaper Alternatives
            </h2>
            <p className="text-xs text-slate-500">{lookalikeData.note}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {lookalikeData.similarProducts.slice(0, 4).map((sim) => (
              <ProductCard key={sim._id} product={sim} />
            ))}
          </div>
        </section>
      )}

      {/* Product Reviews Section */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Customer Reviews & Ratings
            </h2>
            {reviewSummary && (
              <p className="text-xs text-slate-500 mt-0.5">
                Average {reviewSummary.averageRating}/5 across {reviewSummary.totalReviews} reviews (
                {reviewSummary.positivePercentage}% positive)
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={reviewRatingFilter}
              onChange={(e) => setReviewRatingFilter(e.target.value)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
            >
              <option value="">All Stars</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>

            <select
              value={reviewSort}
              onChange={(e) => setReviewSort(e.target.value)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
            >
              <option value="recent">Most Recent</option>
              <option value="helpful">Most Helpful</option>
              <option value="highest">Highest Rating</option>
              <option value="lowest">Lowest Rating</option>
            </select>
          </div>
        </div>

        {/* Rating Distribution */}
        {reviewSummary && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviewSummary.distribution?.[star] || 0;
                const pct = reviewSummary.totalReviews
                  ? Math.round((count / reviewSummary.totalReviews) * 100)
                  : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-10 font-medium">{star} star</span>
                    <div className="flex-1 h-2 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-slate-500">{count}</span>
                  </div>
                );
              })}
            </div>

            {/* Submit Review Form */}
            <div className="md:col-span-2">
              {isAuthenticated ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitReviewMutation.mutate(reviewForm);
                  }}
                  className="space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold">Your Rating:</label>
                    <select
                      value={reviewForm.rating}
                      onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                      className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Review headline"
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                    placeholder="Share your experience with this product..."
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submitReviewMutation.isPending}
                    className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Submit Review
                  </button>
                </form>
              ) : (
                <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 p-4 text-xs text-slate-600 dark:text-slate-300">
                  <Link to="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 underline">
                    Sign in
                  </Link>{' '}
                  to write a product review or vote on helpful reviews.
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {(reviewsList || []).length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">No reviews match the selected filter.</p>
          ) : (
            (reviewsList || []).map((rev) => (
              <div
                key={rev._id}
                className="rounded-md border border-slate-100 dark:border-slate-800 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="flex">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-semibold">{rev.title}</span>
                  </div>
                  <span className="text-[11px] rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-500">
                    {rev.source === 'sample' ? 'Sample Review' : rev.sourcePlatform}
                  </span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">{rev.comment}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{rev.authorName}</span>
                    {rev.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    )}
                    <span>•</span>
                    <span>{new Date(rev.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => helpfulMutation.mutate(rev._id)}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Helpful ({rev.helpfulVotes})
                    </button>
                    <button
                      onClick={() => reportMutation.mutate(rev._id)}
                      className="inline-flex items-center gap-1 hover:text-rose-600"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                    {user && rev.userId && String(rev.userId) === String(user.id) && (
                      <button
                        onClick={() => deleteReviewMutation.mutate(rev._id)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
