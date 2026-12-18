import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Search,
  BarChart3,
  BellRing,
  MapPin,
  Tag,
  ShieldCheck,
  Sparkles,
  Smartphone,
  Laptop,
  Headphones,
  Watch,
  Tv,
  ShoppingBasket,
} from 'lucide-react';
import api from '../services/api';
import { ProductCard } from '../components/products/ProductCard';
import { ReviewCarousel } from '../components/reviews/ReviewCarousel';
import { ProductGridSkeleton, ErrorState } from '../components/common/StateViews';

const CATEGORY_ICONS = {
  smartphones: Smartphone,
  laptops: Laptop,
  headphones: Headphones,
  smartwatches: Watch,
  tvs: Tv,
  groceries: ShoppingBasket,
};

export const HomePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');

  const { data: highlights, isLoading, isError, refetch } = useQuery({
    queryKey: ['homeHighlights'],
    queryFn: async () => {
      const res = await api.get('/products/home/highlights');
      return res.data.data;
    },
  });

  const { data: featuredReviews } = useQuery({
    queryKey: ['featuredReviews'],
    queryFn: async () => {
      const res = await api.get('/reviews/featured');
      return res.data.data;
    },
  });

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigate(`/explore?q=${encodeURIComponent(heroQuery.trim())}`);
  };

  return (
    <div>
      {/* Hero Section: crisp, factual, no purple gradients, no pill buttons */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-4">
              <span>{t('tagline')}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              {t('hero.title')}
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('hero.subtitle')}
            </p>

            <form onSubmit={handleHeroSearch} className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-slate-900 dark:bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors"
              >
                {t('hero.searchBtn')}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/explore"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t('hero.exploreBtn')}
              </Link>
              <Link
                to="/compare"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t('hero.compareBtn')}
              </Link>
              <Link
                to="/ai-assistant"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t('nav.ai')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12 py-10">
        {/* Popular Categories */}
        {highlights?.categories && (
          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-4">
              {t('sections.categories')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {highlights.categories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.slug] || Smartphone;
                return (
                  <Link
                    key={cat._id}
                    to={cat.isGrocery ? '/grocery' : `/explore?category=${cat.slug}`}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-emerald-600 transition-colors"
                  >
                    <Icon className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {cat.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {isLoading ? (
          <ProductGridSkeleton count={4} />
        ) : isError ? (
          <ErrorState message="Could not load product highlights." onRetry={refetch} />
        ) : (
          <>
            {/* Trending Products */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {t('sections.trending')}
                </h2>
                <Link to="/explore" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
                  View all
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {(highlights?.trending || []).slice(0, 4).map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>

            {/* Today's Best Deals */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {t('sections.bestDeals')}
                </h2>
                <Link to="/explore?sort=discount" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
                  View all deals
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {(highlights?.bestDeals || []).slice(0, 4).map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>

            {/* Products with Recent Price Drops */}
            <section>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-4">
                {t('sections.priceDrops')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {(highlights?.recentPriceDrops || []).slice(0, 4).map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>

            {/* Recently Added Products */}
            <section>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-4">
                {t('sections.recent')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {(highlights?.recentProducts || []).slice(0, 4).map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>
          </>
        )}

        {/* Customer Reviews Carousel */}
        {featuredReviews && (
          <ReviewCarousel
            reviews={featuredReviews.reviews || []}
            averageRating={featuredReviews.averageRating}
            totalReviews={featuredReviews.totalReviews}
          />
        )}

        {/* How PriceTrack Works */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6">
            {t('sections.howItWorks')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                Step 1
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Search and Match Exact Models
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Look up products by name, brand, or model number. Exact variants are matched across stores without mixing different storage or color models.
              </p>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                Step 2
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Inspect History and Final Price
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Review 90-day price charts, check PIN-code delivery charges, and apply eligible store coupons to calculate the true effective cost.
              </p>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                Step 3
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Track Drops with Alerts
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Save items to your wishlist with a target price. Scheduled background checks notify you in-app or by email when prices drop.
              </p>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-4">
            {t('sections.features')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: BarChart3,
                title: 'Price History & Trend Stats',
                desc: 'Track lowest, highest, and average recorded prices across 7-day to 1-year windows.',
              },
              {
                icon: BellRing,
                title: 'Real-Time Price Alerts',
                desc: 'Socket.IO in-app alerts and optional email notifications with duplicate-event protection.',
              },
              {
                icon: MapPin,
                title: 'PIN-Code Delivery Intelligence',
                desc: 'Compare fastest delivery and cheapest final price including shipping and eligible discounts.',
              },
              {
                icon: Tag,
                title: 'Coupon & Deal Score',
                desc: 'Evaluate advertised MRP discounts against historical averages to spot genuine price drops.',
              },
              {
                icon: ShieldCheck,
                title: 'Moderated Customer Reviews',
                desc: 'Read product-specific ratings, filter by stars, vote helpful, and submit your own reviews.',
              },
              {
                icon: Sparkles,
                title: 'Database-Backed AI Assistant',
                desc: 'Ask budget or category questions grounded strictly in catalog prices and historical trends.',
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <feat.icon className="h-5 w-5 text-emerald-600 mb-3" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  {feat.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
