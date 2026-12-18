import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { SlidersHorizontal, Link2 } from 'lucide-react';
import api from '../services/api';
import { ProductCard } from '../components/products/ProductCard';
import { ProductGridSkeleton, EmptyState, ErrorState } from '../components/common/StateViews';
import { useToast } from '../context/ToastContext';

export const ExplorePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [fetchUrlInput, setFetchUrlInput] = useState('');
  const [fetchUrlResult, setFetchUrlResult] = useState(null);
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [brand, setBrand] = useState('');
  const [store, setStore] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState(searchParams.get('sort') || 'relevance');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setCategory(searchParams.get('category') || 'all');
    if (searchParams.get('sort')) setSort(searchParams.get('sort'));
  }, [searchParams]);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/products/categories');
      return res.data.data.categories;
    },
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', { q, category, brand, store, minPrice, maxPrice, minRating, sort, page }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category && category !== 'all') params.set('category', category);
      if (brand) params.set('brand', brand);
      if (store) params.set('store', store);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (minRating) params.set('minRating', minRating);
      if (sort) params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '12');

      const res = await api.get(`/products?${params.toString()}`);
      return res.data;
    },
  });

  const fetchByUrlMutation = useMutation({
    mutationFn: (url) => api.post('/products/fetch-url', { url }),
    onSuccess: (res) => {
      const payload = res.data.data;
      setFetchUrlResult(payload);
      if (payload.foundInCatalog && payload.product?._id) {
        addToast('Product found in PriceTrack catalog!', 'success');
        navigate(`/products/${payload.product._id}`);
      } else {
        addToast(res.data.message || 'URL validated.', 'info');
      }
    },
    onError: (err) => {
      setFetchUrlResult(null);
      addToast(err.response?.data?.message || 'Invalid or unsupported product URL.', 'error');
    },
  });

  const products = data?.data?.products || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  const handleReset = () => {
    setQ('');
    setCategory('all');
    setBrand('');
    setStore('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setSort('relevance');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Explore Products</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {meta.total} products available across tracked stores
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Sort by:</label>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
          >
            <option value="relevance">Relevance / Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
            <option value="rating">Customer Rating</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 mb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (fetchUrlInput.trim()) fetchByUrlMutation.mutate(fetchUrlInput.trim());
          }}
          className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">
            <Link2 className="h-4 w-4 text-emerald-600" />
            Fetch Product by URL:
          </div>
          <input
            type="url"
            value={fetchUrlInput}
            onChange={(e) => setFetchUrlInput(e.target.value)}
            placeholder="Paste Amazon India, Flipkart, Myntra, Croma, or JioMart product URL..."
            className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={fetchByUrlMutation.isPending}
            className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {fetchByUrlMutation.isPending ? 'Checking...' : 'Fetch URL'}
          </button>
        </form>
        {fetchUrlResult && !fetchUrlResult.foundInCatalog && (
          <div className="mt-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-200">
            <strong>{fetchUrlResult.retailer?.name}:</strong> {fetchUrlResult.reason}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <aside className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 h-fit space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </span>
            <button onClick={handleReset} className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline">
              Reset
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Keyword or Product URL</label>
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. iPhone, M2, MacBook"
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="all">All Categories</option>
              {(categoriesData || []).map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Brand</label>
            <input
              type="text"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. Apple, Samsung, Sony"
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Store</label>
            <select
              value={store}
              onChange={(e) => {
                setStore(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="">All Stores</option>
              <option value="Amazon India">Amazon India</option>
              <option value="Flipkart">Flipkart</option>
              <option value="Croma">Croma</option>
              <option value="Reliance Digital">Reliance Digital</option>
              <option value="BigBasket">BigBasket</option>
              <option value="JioMart">JioMart</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Min Price (INR)</label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="0"
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Max Price (INR)</label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="100000"
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="">Any Rating</option>
              <option value="4">4 stars & up</option>
              <option value="3">3 stars & up</option>
            </select>
          </div>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <ProductGridSkeleton count={6} />
          ) : isError ? (
            <ErrorState message="Failed to load products." onRetry={refetch} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try clearing some filters or searching for another brand or model."
              action={
                <button
                  onClick={handleReset}
                  className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Clear Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {meta.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <button
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
