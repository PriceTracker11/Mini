import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { EmptyState } from '../components/common/StateViews';

export const ComparePage = () => {
  const { formatPrice } = useCurrency();
  const [selectedIds, setSelectedIds] = useState([]);

  const { data: catalogData } = useQuery({
    queryKey: ['allProductsForCompare'],
    queryFn: async () => {
      const res = await api.get('/products?limit=30&isGrocery=false');
      return res.data.data.products;
    },
  });

  const { data: comparisonData, isFetching } = useQuery({
    queryKey: ['specCompare', selectedIds],
    queryFn: async () => {
      const res = await api.get(`/products/specs/compare?ids=${selectedIds.join(',')}`);
      return res.data.data;
    },
    enabled: selectedIds.length >= 2,
  });

  const toggleProduct = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Product Specification Comparison
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Select 2 to 4 products to compare their specifications and current best prices side by side. Differences are highlighted.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 mb-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Select Products ({selectedIds.length}/4 selected)
        </div>
        <div className="flex flex-wrap gap-2">
          {(catalogData || []).map((p) => {
            const active = selectedIds.includes(p._id);
            return (
              <button
                key={p._id}
                onClick={() => toggleProduct(p._id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-600 dark:border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-400'
                }`}
              >
                {p.brand} {p.name.slice(0, 32)}
              </button>
            );
          })}
        </div>
      </div>

      {selectedIds.length < 2 ? (
        <EmptyState
          title="Select at least 2 products"
          description="Choose any two or more smartphones, laptops, headphones, smartwatches, or TVs above to compare specifications."
        />
      ) : isFetching ? (
        <div className="h-64 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : comparisonData ? (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-48">
                  Specification
                </th>
                {comparisonData.products.map((p) => (
                  <th key={p._id} className="p-4 min-w-[200px]">
                    <Link
                      to={`/products/${p._id}`}
                      className="font-semibold text-slate-900 dark:text-white hover:text-emerald-600"
                    >
                      {p.name}
                    </Link>
                    <div className="text-xs text-slate-500 mt-0.5">{p.modelNumber}</div>
                    <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                      {formatPrice(p.currentBestPrice, p.currency)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {comparisonData.specComparison.map((row) => (
                <tr
                  key={row.key}
                  className={row.hasDifference ? 'bg-amber-50/40 dark:bg-amber-950/10' : ''}
                >
                  <td className="p-4 font-medium text-slate-700 dark:text-slate-300">
                    {row.key}
                    {row.hasDifference && (
                      <span className="ml-2 inline-block rounded bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                        Diff
                      </span>
                    )}
                  </td>
                  {row.values.map((val, idx) => (
                    <td key={idx} className="p-4 text-slate-800 dark:text-slate-200">
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
};
