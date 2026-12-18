import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, ShoppingCart } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';

export const CartPage = () => {
  const { isAuthenticated } = useAuth();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();

  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => (await api.get('/cart')).data.data.cart,
    enabled: isAuthenticated,
  });

  const { data: optimization } = useQuery({
    queryKey: ['cartOptimize', cart?.items?.length],
    queryFn: async () => (await api.get('/cart/optimize')).data.data,
    enabled: isAuthenticated && (cart?.items?.length || 0) > 0,
  });

  const removeMutation = useMutation({
    mutationFn: (productId) => api.delete(`/cart/items/${productId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['cartOptimize'] });
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Smart Cart Optimizer</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Sign in to compare buying your entire basket from one store versus splitting across multiple stores.
        </p>
        <Link to="/login" className="rounded-md bg-slate-900 dark:bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-2">
        <ShoppingCart className="h-6 w-6 text-emerald-600" />
        <h1 className="text-2xl font-bold">Smart Cart Optimizer</h1>
      </div>

      {!cart?.items?.length ? (
        <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
          Your cart is empty. Add products from the Explore page to optimize multi-store checkout.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-base font-bold">Basket Items</h2>
            {cart.items.map((item) => (
              <div key={item._id} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 text-sm">
                <div>
                  <div className="font-semibold">{item.productId?.name}</div>
                  <div className="text-xs text-slate-500">Qty: {item.quantity}</div>
                </div>
                <button
                  onClick={() => removeMutation.mutate(item.productId?._id)}
                  className="text-rose-600 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {optimization && (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h2 className="text-base font-bold mb-3">Single-Store Checkout Comparison</h2>
                <div className="space-y-2">
                  {optimization.singleStoreOptions.map((opt) => (
                    <div key={opt.storeName} className="rounded bg-slate-50 dark:bg-slate-800/60 p-3 text-xs flex justify-between">
                      <div>
                        <div className="font-bold text-sm">{opt.storeName}</div>
                        <div className="text-slate-500">
                          Covers {opt.coveredItems}/{opt.totalItems} items | Delivery: {formatPrice(opt.deliveryCharge, 'INR')}
                        </div>
                      </div>
                      <div className="text-right font-bold text-sm">
                        {formatPrice(opt.totalCost, 'INR')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {optimization.splitStrategy && (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-5">
                  <h2 className="text-base font-bold text-emerald-900 dark:text-emerald-200">
                    Recommended Split Strategy: {formatPrice(optimization.splitStrategy.totalProductCost, 'INR')}
                  </h2>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 mb-3">
                    Splitting across {optimization.splitStrategy.storeCount} store(s) for lowest item prices:
                  </p>
                  <ul className="space-y-1 text-xs">
                    {optimization.splitStrategy.items.map((it, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>{it.productName} ({it.storeName})</span>
                        <span className="font-semibold">{formatPrice(it.lineTotal, 'INR')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
