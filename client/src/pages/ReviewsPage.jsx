import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, ThumbsUp, ShieldCheck, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const ReviewsPage = () => {
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [sort, setSort] = useState('recent');
  const [rating, setRating] = useState('');
  const [platformForm, setPlatformForm] = useState({
    rating: 5,
    category: 'Overall Experience',
    title: '',
    comment: '',
  });

  const { data: platformData } = useQuery({
    queryKey: ['platformReviews'],
    queryFn: async () => (await api.get('/platform-reviews')).data.data,
  });

  const submitPlatformMutation = useMutation({
    mutationFn: (payload) => api.post('/platform-reviews', payload),
    onSuccess: () => {
      addToast('Thank you for reviewing PriceTrack!', 'success');
      setPlatformForm({ rating: 5, category: 'Overall Experience', title: '', comment: '' });
      queryClient.invalidateQueries({ queryKey: ['platformReviews'] });
    },
    onError: (err) => addToast(err.response?.data?.message || 'Failed to submit review.', 'error'),
  });

  const deletePlatformMutation = useMutation({
    mutationFn: (id) => api.delete(`/platform-reviews/${id}`),
    onSuccess: () => {
      addToast('Review deleted.', 'success');
      queryClient.invalidateQueries({ queryKey: ['platformReviews'] });
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['allReviews', sort, rating],
    queryFn: async () => {
      const params = new URLSearchParams({ sort });
      if (rating) params.set('rating', rating);
      const res = await api.get(`/reviews?${params.toString()}`);
      return res.data.data.reviews;
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Platform Reviews Section */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Share Your Experience with PriceTrack
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Genuine user feedback about the PriceTrack platform, comparison tools, and GL-Mitra.
            </p>
          </div>
          {platformData?.analytics && (
            <div className="text-right">
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {platformData.analytics.averageRating} / 5
              </div>
              <div className="text-xs text-slate-500">
                {platformData.analytics.totalReviews} platform reviews
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {platformData?.analytics && (
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((s) => (
                <div key={s} className="flex items-center gap-2 text-xs">
                  <span className="w-10 font-medium">{s} star</span>
                  <div className="flex-1 h-2 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${platformData.analytics.percentages?.[s] || 0}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-slate-500">
                    {platformData.analytics.percentages?.[s] || 0}%
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="md:col-span-2">
            {isAuthenticated ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitPlatformMutation.mutate(platformForm);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={platformForm.rating}
                    onChange={(e) => setPlatformForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                  <select
                    value={platformForm.category}
                    onChange={(e) => setPlatformForm((f) => ({ ...f, category: e.target.value }))}
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="Overall Experience">Overall Experience</option>
                    <option value="UI/UX">UI/UX</option>
                    <option value="Product Comparison">Product Comparison</option>
                    <option value="Price Tracking">Price Tracking</option>
                    <option value="Grocery Comparison">Grocery Comparison</option>
                    <option value="AI Assistant">AI Assistant</option>
                    <option value="Customer Support">Customer Support</option>
                    <option value="Suggestions">Suggestions</option>
                  </select>
                </div>
                <input
                  required
                  placeholder="Review title"
                  value={platformForm.title}
                  onChange={(e) => setPlatformForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Tell us about your experience with PriceTrack..."
                  value={platformForm.comment}
                  onChange={(e) => setPlatformForm((f) => ({ ...f, comment: e.target.value }))}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitPlatformMutation.isPending}
                  className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Submit Platform Review
                </button>
              </form>
            ) : (
              <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 p-4 text-xs text-slate-600 dark:text-slate-300">
                <Link to="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 underline">
                  Sign in
                </Link>{' '}
                to submit a platform review.
              </div>
            )}
          </div>
        </div>

        {(platformData?.reviews || []).length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            {platformData.reviews.map((pr) => (
              <div key={pr._id} className="rounded-md border border-slate-100 dark:border-slate-800 p-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold">{pr.authorName}</span>
                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px]">{pr.category}</span>
                </div>
                <div className="flex items-center gap-0.5 mb-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-3.5 w-3.5 ${i < pr.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                  ))}
                </div>
                <div className="text-sm font-semibold">{pr.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{pr.comment}</p>
                {user && String(pr.userId) === String(user.id) && (
                  <button
                    onClick={() => deletePlatformMutation.mutate(pr._id)}
                    className="mt-2 inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Product Reviews</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Browse PriceTrack product reviews and clearly labelled sample reviews.
          </p>
        </div>

        <div className="flex gap-2">
          <select
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
          >
            <option value="">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
          >
            <option value="recent">Most Recent</option>
            <option value="helpful">Most Helpful</option>
            <option value="highest">Highest Rating</option>
            <option value="lowest">Lowest Rating</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data || []).map((rev) => (
            <div
              key={rev._id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-500">
                  {rev.source === 'sample' ? 'Sample Review' : rev.sourcePlatform}
                </span>
              </div>

              {rev.productId && (
                <Link
                  to={`/products/${rev.productId._id}`}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {rev.productId.name}
                </Link>
              )}

              <h3 className="text-sm font-semibold mt-1">{rev.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{rev.comment}</p>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
                  {rev.authorName}
                  {rev.isVerifiedPurchase && <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ThumbsUp className="h-3.5 w-3.5" /> {rev.helpfulVotes}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
