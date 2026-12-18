import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export const CouponsPage = () => {
  const { addToast } = useToast();
  const [storeFilter, setStoreFilter] = useState('');

  const { data: coupons, isLoading } = useQuery({
    queryKey: ['coupons', storeFilter],
    queryFn: async () => {
      const params = storeFilter ? `?store=${encodeURIComponent(storeFilter)}` : '';
      const res = await api.get(`/coupons${params}`);
      return res.data.data.coupons;
    },
  });

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    addToast(`Copied coupon code ${code}`, 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Coupon Finder</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Store-specific discount codes with eligibility conditions and verification status.
          </p>
        </div>

        <select
          value={storeFilter}
          onChange={(e) => setStoreFilter(e.target.value)}
          className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="">All Stores</option>
          <option value="Amazon India">Amazon India</option>
          <option value="Flipkart">Flipkart</option>
          <option value="BigBasket">BigBasket</option>
        </select>
      </div>

      {isLoading ? (
        <div className="h-40 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(coupons || []).map((c) => (
            <div
              key={c._id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold uppercase text-slate-500">{c.storeName}</span>
                  {c.validationStatus === 'verified' ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 dark:bg-amber-950 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                      <AlertCircle className="h-3.5 w-3.5" /> Unverified
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white">{c.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{c.description}</p>
                {c.eligibilityNotes && (
                  <p className="text-xs text-slate-500 mt-2">{c.eligibilityNotes}</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="text-xs text-slate-500">
                  Min order: INR {c.minPurchaseAmount || 0} | Expires:{' '}
                  {new Date(c.expiresAt).toLocaleDateString('en-IN')}
                </div>
                <button
                  onClick={() => copyCode(c.code)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-mono font-bold hover:bg-slate-100"
                >
                  {c.code}
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
