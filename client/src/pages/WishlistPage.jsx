import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, Bell, Share2, Plus } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { ProductImage } from '../components/common/ProductImage';
import { useToast } from '../context/ToastContext';

export const WishlistPage = () => {
  const { isAuthenticated } = useAuth();
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [newListName, setNewListName] = useState('');
  const [sharedTitle, setSharedTitle] = useState('');
  const [joinToken, setJoinToken] = useState('');

  const { data: wishlists } = useQuery({
    queryKey: ['wishlists'],
    queryFn: async () => (await api.get('/wishlist')).data.data.wishlists,
    enabled: isAuthenticated,
  });

  const { data: alerts } = useQuery({
    queryKey: ['alerts'],
    queryFn: async () => (await api.get('/alerts')).data.data.alerts,
    enabled: isAuthenticated,
  });

  const { data: sharedWishlists } = useQuery({
    queryKey: ['sharedWishlists'],
    queryFn: async () => (await api.get('/shared-wishlists')).data.data.sharedWishlists,
    enabled: isAuthenticated,
  });

  const createWishlistMutation = useMutation({
    mutationFn: (name) => api.post('/wishlist', { name }),
    onSuccess: () => {
      setNewListName('');
      queryClient.invalidateQueries({ queryKey: ['wishlists'] });
      addToast('Wishlist created.', 'success');
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: ({ wishlistId, productId }) => api.delete(`/wishlist/${wishlistId}/items/${productId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlists'] }),
  });

  const toggleAlertMutation = useMutation({
    mutationFn: (id) => api.put(`/alerts/${id}/toggle`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['alerts'] }),
  });

  const deleteAlertMutation = useMutation({
    mutationFn: (id) => api.delete(`/alerts/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['alerts'] }),
  });

  const createSharedMutation = useMutation({
    mutationFn: (title) => api.post('/shared-wishlists', { title }),
    onSuccess: () => {
      setSharedTitle('');
      queryClient.invalidateQueries({ queryKey: ['sharedWishlists'] });
      addToast('Shared wishlist created.', 'success');
    },
  });

  const joinSharedMutation = useMutation({
    mutationFn: (token) => api.post(`/shared-wishlists/join/${token}`),
    onSuccess: () => {
      setJoinToken('');
      queryClient.invalidateQueries({ queryKey: ['sharedWishlists'] });
      addToast('Joined shared wishlist.', 'success');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Invalid invite token.', 'error'),
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Wishlist & Price Alerts</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Sign in to manage multiple wishlists, set target price alerts, and collaborate on shared lists.
        </p>
        <Link to="/login" className="rounded-md bg-slate-900 dark:bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Personal Wishlists */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Wishlists</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newListName.trim()) createWishlistMutation.mutate(newListName.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="New wishlist name"
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Create
            </button>
          </form>
        </div>

        {(wishlists || []).map((wl) => (
          <div
            key={wl._id}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <h2 className="text-base font-bold mb-3">
              {wl.name} ({wl.items.length})
            </h2>
            {wl.items.length === 0 ? (
              <p className="text-xs text-slate-500">No products saved in this wishlist yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {wl.items.map((item) => {
                  const prod = item.productId;
                  if (!prod) return null;
                  const diff = item.targetPrice ? prod.currentBestPrice - item.targetPrice : null;
                  return (
                    <div key={item._id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <ProductImage
                          src={prod.imageUrl}
                          alt={prod.name}
                          categorySlug={prod.categorySlug}
                          className="h-12 w-12 shrink-0"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/products/${prod._id}`}
                            className="text-sm font-semibold hover:text-emerald-600 block truncate"
                          >
                            {prod.name}
                          </Link>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Current:{' '}
                            {prod.currentBestPrice > 0
                              ? formatPrice(prod.currentBestPrice, prod.currency)
                              : 'Price Unavailable'}
                            {item.targetPrice && ` | Target: ${formatPrice(item.targetPrice, prod.currency)}`}
                            {diff !== null && prod.currentBestPrice > 0 && ` | Diff: ${diff > 0 ? '+' : ''}${formatPrice(diff, prod.currency)}`}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          removeItemMutation.mutate({ wishlistId: wl._id, productId: prod._id })
                        }
                        className="text-rose-600 p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950 rounded"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Price Alerts */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold">Active Price Alerts</h2>
        </div>
        {(alerts || []).length === 0 ? (
          <p className="text-xs text-slate-500">No price alerts configured yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(alerts || []).map((alert) => (
              <div key={alert._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-semibold">{alert.productId?.name || 'Product'}</div>
                  <div className="text-xs text-slate-500">
                    Condition: {alert.condition.replace('_', ' ')}
                    {alert.targetPrice ? ` (${formatPrice(alert.targetPrice, 'INR')})` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleAlertMutation.mutate(alert._id)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      alert.isActive
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800'
                    }`}
                  >
                    {alert.isActive ? 'Enabled' : 'Paused'}
                  </button>
                  <button
                    onClick={() => deleteAlertMutation.mutate(alert._id)}
                    className="text-rose-600 p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Shared Wishlists */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Share2 className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold">Shared Wishlists</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (sharedTitle.trim()) createSharedMutation.mutate(sharedTitle.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={sharedTitle}
              onChange={(e) => setSharedTitle(e.target.value)}
              placeholder="Create shared list title..."
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-md bg-slate-900 dark:bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">
              Create
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinToken.trim()) joinSharedMutation.mutate(joinToken.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={joinToken}
              onChange={(e) => setJoinToken(e.target.value)}
              placeholder="Paste invite token to join..."
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold">
              Join
            </button>
          </form>
        </div>

        <div className="space-y-2">
          {(sharedWishlists || []).map((sw) => (
            <div key={sw._id} className="rounded-md bg-slate-50 dark:bg-slate-800/60 p-3 text-xs flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-bold text-sm">{sw.title}</div>
                <div className="text-slate-500">
                  Owner: {sw.ownerId?.name} | Collaborators: {sw.collaborators?.length || 0} | Items:{' '}
                  {sw.items?.length || 0}
                </div>
              </div>
              <div className="font-mono text-[11px] bg-white dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 self-center">
                Invite Token: {sw.inviteToken}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
