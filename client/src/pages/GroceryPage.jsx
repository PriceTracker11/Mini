import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Plus, Minus, Trash2, ShoppingBasket, ExternalLink, Search } from 'lucide-react';
import api from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { openValidatedStoreUrl } from '../utils/redirectHelper';
import { ProductImage } from '../components/common/ProductImage';

const GUEST_CART_KEY = 'pricetrack_grocery_cart';

export const GroceryPage = () => {
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);

  const [basket, setBasket] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(basket));
  }, [basket]);

  const { data: categories } = useQuery({
    queryKey: ['groceryCategories'],
    queryFn: async () => (await api.get('/grocery/categories')).data.data.categories,
  });

  const { data: productsRes, isLoading } = useQuery({
    queryKey: ['groceryProducts', query, selectedCategory, sort, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        q: query,
        category: selectedCategory,
        sort,
        page: String(page),
        limit: '18',
      });
      return (await api.get(`/grocery/products?${params.toString()}`)).data;
    },
  });

  const optimizeMutation = useMutation({
    mutationFn: (items) => api.post('/grocery/optimize-basket', { items }),
  });

  const products = productsRes?.data?.products || [];
  const meta = productsRes?.meta || { page: 1, totalPages: 1, total: 0 };

  const addToBasket = (product) => {
    setBasket((prev) => {
      const existing = prev.find((i) => i.productId === product._id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product._id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          unit: `${product.quantity || 1} ${product.unit || 'unit'}`,
          unitPrice: product.currentBestPrice,
          quantity: 1,
          bestListing: product.bestListing,
        },
      ];
    });
    addToast(`Added ${product.name} to grocery cart.`, 'success');
  };

  const updateQty = (productId, delta) => {
    setBasket((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromBasket = (productId) => {
    setBasket((prev) => prev.filter((i) => i.productId !== productId));
  };

  const cartSubtotal = basket.reduce((sum, i) => sum + (i.unitPrice || 0) * i.quantity, 0);
  const optResult = optimizeMutation.data?.data?.data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Grocery Store & Price Comparison
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {meta.total} grocery items across 20 categories. Compare Blinkit, Zepto, Swiggy Instamart, BigBasket, and JioMart.
          </p>
        </div>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="relevance">Sort: Popularity</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name">Name: A to Z</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Category Sidebar */}
        <aside className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 h-fit">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Grocery Categories
          </h2>
          <div className="space-y-1 max-h-[480px] overflow-y-auto pr-1">
            <button
              onClick={() => {
                setSelectedCategory('all');
                setPage(1);
              }}
              className={`w-full text-left px-3 py-1.5 rounded-md text-xs font-medium ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white dark:bg-emerald-600'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              All Grocery Categories
            </button>
            {(categories || []).map((c) => (
              <button
                key={c._id}
                onClick={() => {
                  setSelectedCategory(c.slug);
                  setPage(1);
                }}
                className={`w-full text-left px-3 py-1.5 rounded-md text-xs font-medium ${
                  selectedCategory === c.slug
                    ? 'bg-slate-900 text-white dark:bg-emerald-600'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search groceries (e.g. Rice, Milk, Oil, Snacks)..."
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-sm"
            />
          </div>

          {isLoading ? (
            <div className="h-64 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map((p) => (
                <div
                  key={p._id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <ProductImage
                      src={p.imageUrl}
                      alt={p.name}
                      categorySlug={p.categorySlug}
                      className="h-28 w-full mb-2.5"
                    />
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold">{p.brand}</span>
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px]">
                        {p.quantity} {p.unit}
                      </span>
                    </div>
                    <Link
                      to={`/products/${p._id}`}
                      className="block text-sm font-semibold text-slate-900 dark:text-white mt-1 line-clamp-2 hover:text-emerald-700 dark:hover:text-emerald-400"
                    >
                      {p.name}
                    </Link>
                    {p.pricePerUnit > 0 && (
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Unit rate: {formatPrice(p.pricePerUnit, p.currency)} / {p.unit}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {p.listings.slice(0, 3).map((l) => (
                        <button
                          key={l._id}
                          onClick={() => openValidatedStoreUrl(l, addToast)}
                          className="inline-flex items-center gap-1 rounded bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium hover:bg-slate-200 dark:hover:bg-slate-700"
                          title={`Open ${l.storeName} product page`}
                        >
                          {l.storeName}: {l.price !== null && l.price > 0 ? formatPrice(l.price, l.currency) : 'Unavailable'}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    {p.currentBestPrice !== null && p.currentBestPrice > 0 ? (
                      <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                        {formatPrice(p.currentBestPrice, p.currency)}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                        Price Unavailable
                      </span>
                    )}
                    <button
                      onClick={() => addToBasket(p)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500">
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
        </div>

        {/* Cart & Checkout Redirection */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 h-fit space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBasket className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold">Grocery Cart ({basket.length})</h2>
            </div>
            <span className="text-sm font-bold">{formatPrice(cartSubtotal, 'INR')}</span>
          </div>

          {basket.length === 0 ? (
            <p className="text-xs text-slate-500">Add grocery items to compare store totals and checkout.</p>
          ) : (
            <>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                {basket.map((item) => (
                  <div key={item.productId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold truncate">{item.name}</div>
                      <div className="text-slate-500">
                        {formatPrice(item.unitPrice * item.quantity, 'INR')} ({item.unit})
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateQty(item.productId, -1)}
                        className="p-1 rounded border border-slate-200 dark:border-slate-700"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.productId, 1)}
                        className="p-1 rounded border border-slate-200 dark:border-slate-700"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => removeFromBasket(item.productId)}
                        className="text-rose-600 p-1 ml-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() =>
                  optimizeMutation.mutate(
                    basket.map((b) => ({ productId: b.productId, quantity: b.quantity }))
                  )
                }
                className="w-full rounded-md bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Compare Stores & Checkout Links
              </button>
            </>
          )}

          {optResult && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <p className="text-[11px] text-slate-500">{optResult.checkoutNote}</p>
              {optResult.storeTotals.slice(0, 3).map((st) => (
                <div key={st.storeId} className="rounded bg-slate-50 dark:bg-slate-800/60 p-3 text-xs space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span>{st.storeName}</span>
                    <span>{formatPrice(st.total, 'INR')}</span>
                  </div>
                  <div className="text-slate-500">
                    Covers {st.coveredItems}/{st.totalRequestedItems} items | Delivery:{' '}
                    {formatPrice(st.deliveryCharge, 'INR')}
                  </div>
                  {st.items && st.items.length > 0 && (
                    <div className="pt-1 space-y-1">
                      {st.items.map((it) => (
                        <a
                          key={it.productId}
                          href={it.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            if (it.listingId) {
                              e.preventDefault();
                              openValidatedStoreUrl({ _id: it.listingId, productUrl: it.productUrl }, addToast);
                            }
                          }}
                          className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          <span className="truncate">{it.productName}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 ml-1" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
