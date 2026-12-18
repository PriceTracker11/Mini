import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowBigUp, ArrowBigDown, ExternalLink, Flag, Plus } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

export const DealsPage = () => {
  const { isAuthenticated } = useAuth();
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    storeName: 'Amazon India',
    productUrl: '',
    dealPrice: '',
    regularPrice: '',
    couponCode: '',
    description: '',
  });

  const { data: deals, isLoading } = useQuery({
    queryKey: ['communityDeals'],
    queryFn: async () => {
      const res = await api.get('/deals');
      return res.data.data.deals;
    },
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => api.post('/deals', payload),
    onSuccess: () => {
      addToast('Community deal posted.', 'success');
      setShowForm(false);
      setForm({
        title: '',
        storeName: 'Amazon India',
        productUrl: '',
        dealPrice: '',
        regularPrice: '',
        couponCode: '',
        description: '',
      });
      queryClient.invalidateQueries({ queryKey: ['communityDeals'] });
    },
    onError: (err) => addToast(err.response?.data?.message || 'Failed to submit deal.', 'error'),
  });

  const voteMutation = useMutation({
    mutationFn: ({ id, direction }) => api.post(`/deals/${id}/vote`, { direction }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['communityDeals'] }),
    onError: (err) => addToast(err.response?.data?.message || 'Sign in to vote on deals.', 'error'),
  });

  const reportMutation = useMutation({
    mutationFn: (id) => api.post(`/deals/${id}/report`),
    onSuccess: () => addToast('Deal reported for moderation.', 'info'),
    onError: (err) => addToast(err.response?.data?.message || 'Sign in to report deals.', 'error'),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Community Deals</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            User-submitted price drops with duplicate URL protection and community voting.
          </p>
        </div>
        {isAuthenticated && (
          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Submit Deal
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate({
              ...form,
              dealPrice: Number(form.dealPrice),
              regularPrice: Number(form.regularPrice || form.dealPrice),
            });
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <input
            required
            placeholder="Deal Title"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Store Name (e.g. Amazon India)"
            value={form.storeName}
            onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            type="url"
            placeholder="Product URL (https://...)"
            value={form.productUrl}
            onChange={(e) => setForm((f) => ({ ...f, productUrl: e.target.value }))}
            className="md:col-span-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Deal Price (INR)"
            value={form.dealPrice}
            onChange={(e) => setForm((f) => ({ ...f, dealPrice: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Regular Price (INR)"
            value={form.regularPrice}
            onChange={(e) => setForm((f) => ({ ...f, regularPrice: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            placeholder="Coupon Code (optional)"
            value={form.couponCode}
            onChange={(e) => setForm((f) => ({ ...f, couponCode: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            placeholder="Short notes"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <div className="md:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Post Deal
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="h-40 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="space-y-4">
          {(deals || []).map((deal) => (
            <div
              key={deal._id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1">
                  <button onClick={() => voteMutation.mutate({ id: deal._id, direction: 'up' })}>
                    <ArrowBigUp className="h-5 w-5 text-slate-600 hover:text-emerald-600" />
                  </button>
                  <span className="text-xs font-bold">{deal.voteScore}</span>
                  <button onClick={() => voteMutation.mutate({ id: deal._id, direction: 'down' })}>
                    <ArrowBigDown className="h-5 w-5 text-slate-600 hover:text-rose-600" />
                  </button>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{deal.storeName}</span>
                    <span>•</span>
                    <span>Shared by {deal.submittedBy?.name || 'Member'}</span>
                    {deal.couponCode && (
                      <span className="rounded bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                        Code: {deal.couponCode}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">{deal.title}</h3>
                  {deal.description && <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{deal.description}</p>}
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {formatPrice(deal.dealPrice, deal.currency)}
                    </span>
                    {deal.regularPrice > deal.dealPrice && (
                      <span className="text-xs line-through text-slate-400">
                        {formatPrice(deal.regularPrice, deal.currency)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  onClick={() => reportMutation.mutate(deal._id)}
                  className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                  title="Report invalid deal"
                >
                  <Flag className="h-4 w-4" />
                </button>
                <a
                  href={deal.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Open Deal
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
