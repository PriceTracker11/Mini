import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { PriceHistoryChart } from '../components/charts/PriceHistoryChart';

export const PriceHistoryPage = () => {
  const { data: products } = useQuery({
    queryKey: ['historyExplorerProducts'],
    queryFn: async () => {
      const res = await api.get('/products?limit=25');
      return res.data.data.products;
    },
  });

  const [selectedId, setSelectedId] = useState('');
  const activeId = selectedId || (products && products[0]?._id) || '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Price History Explorer</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Select any tracked product to inspect its 7-day to 1-year historical price movements.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <label className="block text-xs font-semibold mb-2">Choose Product</label>
        <select
          value={activeId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full max-w-xl rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
        >
          {(products || []).map((p) => (
            <option key={p._id} value={p._id}>
              {p.brand} - {p.name} ({p.modelNumber})
            </option>
          ))}
        </select>
      </div>

      {activeId && <PriceHistoryChart productId={activeId} />}
    </div>
  );
};
