import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Download, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

export const AnalyticsPage = () => {
  const { isAuthenticated } = useAuth();
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [budgetLimit, setBudgetLimit] = useState('');
  const [purchaseForm, setPurchaseForm] = useState({
    productName: '',
    categoryName: 'Smartphones',
    storeName: 'Amazon India',
    amountPaid: '',
    mrpOrReferencePrice: '',
    notes: '',
  });

  const { data: summary } = useQuery({
    queryKey: ['analyticsSummary'],
    queryFn: async () => (await api.get('/analytics/summary')).data.data,
    enabled: isAuthenticated,
  });

  const addPurchaseMutation = useMutation({
    mutationFn: (payload) => api.post('/analytics/purchases', payload),
    onSuccess: () => {
      addToast('Manual purchase logged.', 'success');
      setPurchaseForm({
        productName: '',
        categoryName: 'Smartphones',
        storeName: 'Amazon India',
        amountPaid: '',
        mrpOrReferencePrice: '',
        notes: '',
      });
      queryClient.invalidateQueries({ queryKey: ['analyticsSummary'] });
    },
  });

  const deletePurchaseMutation = useMutation({
    mutationFn: (id) => api.delete(`/analytics/purchases/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['analyticsSummary'] }),
  });

  const saveBudgetMutation = useMutation({
    mutationFn: (monthlyLimit) => api.post('/analytics/budget', { monthlyLimit: Number(monthlyLimit) }),
    onSuccess: () => {
      addToast('Monthly budget updated.', 'success');
      queryClient.invalidateQueries({ queryKey: ['analyticsSummary'] });
    },
  });

  const handleExportCsv = async () => {
    const res = await api.get('/analytics/export/csv', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pricetrack-purchases.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Spend Lens & Shopping Analytics</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Sign in to track your monthly spending, savings, budgets, and export purchase history.
        </p>
        <Link to="/login" className="rounded-md bg-slate-900 dark:bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Spend Lens & Shopping Analytics
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Personal spending breakdown, budget tracking, and manually logged purchase history.
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Total Recorded Spend</div>
              <div className="text-xl font-bold mt-1">{formatPrice(summary.totalSpent, 'INR')}</div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Money Saved vs Reference</div>
              <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                {formatPrice(summary.totalSaved, 'INR')}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Wishlist Value</div>
              <div className="text-xl font-bold mt-1">{formatPrice(summary.wishlistValue, 'INR')}</div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Monthly Budget ({summary.currentMonth})</div>
              <div className="text-xl font-bold mt-1">
                {summary.budget ? formatPrice(summary.budget.monthlyLimit, 'INR') : 'Not set'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h2 className="text-base font-bold mb-4">Spending by Category</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.categoryBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#059669" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
              <div>
                <h2 className="text-base font-bold mb-2">Set Monthly Budget</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (budgetLimit) saveBudgetMutation.mutate(budgetLimit);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="number"
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(e.target.value)}
                    placeholder="Monthly limit (INR)"
                    className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Save Budget
                  </button>
                </form>
              </div>

              <div>
                <h2 className="text-base font-bold mb-2">Log Manual Purchase</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addPurchaseMutation.mutate({
                      ...purchaseForm,
                      amountPaid: Number(purchaseForm.amountPaid),
                      mrpOrReferencePrice: Number(purchaseForm.mrpOrReferencePrice || purchaseForm.amountPaid),
                    });
                  }}
                  className="grid grid-cols-2 gap-2.5"
                >
                  <input
                    required
                    placeholder="Product name"
                    value={purchaseForm.productName}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, productName: e.target.value }))}
                    className="col-span-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Category"
                    value={purchaseForm.categoryName}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, categoryName: e.target.value }))}
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Store"
                    value={purchaseForm.storeName}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, storeName: e.target.value }))}
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Amount paid (INR)"
                    value={purchaseForm.amountPaid}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, amountPaid: e.target.value }))}
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Reference MRP (INR)"
                    value={purchaseForm.mrpOrReferencePrice}
                    onChange={(e) =>
                      setPurchaseForm((f) => ({ ...f, mrpOrReferencePrice: e.target.value }))
                    }
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="col-span-2 inline-flex items-center justify-center gap-1 rounded-md bg-emerald-600 py-2 text-xs font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" /> Add Manual Purchase
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-base font-bold mb-3">Purchase History</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.purchases.map((p) => (
                <div key={p._id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-semibold">
                      {p.productName}{' '}
                      <span className="ml-2 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">
                        {p.entrySource}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {p.categoryName} | {p.storeName} | {new Date(p.purchasedAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">{formatPrice(p.amountPaid, p.currency)}</span>
                    <button
                      onClick={() => deletePurchaseMutation.mutate(p._id)}
                      className="text-rose-600 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
