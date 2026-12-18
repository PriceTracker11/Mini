import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Check, X, Trash2, Mail, Database } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCurrency } from '../context/CurrencyContext';

export const AdminPage = () => {
  const { isAdmin } = useAuth();
  const { addToast } = useToast();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();

  const [inviteEmail, setInviteEmail] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [grocSearch, setGrocSearch] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const { data: overview } = useQuery({
    queryKey: ['adminOverview'],
    queryFn: async () => (await api.get('/admin/overview')).data.data,
    enabled: isAdmin,
  });

  const { data: users } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: async () => (await api.get('/admin/users')).data.data.users,
    enabled: isAdmin,
  });

  const { data: invitations } = useQuery({
    queryKey: ['adminInvitations'],
    queryFn: async () => (await api.get('/admin/invitations')).data.data.invitations,
    enabled: isAdmin,
  });

  const { data: adminProducts } = useQuery({
    queryKey: ['adminProducts', prodSearch],
    queryFn: async () =>
      (await api.get(`/admin/products?q=${encodeURIComponent(prodSearch)}`)).data.data.products,
    enabled: isAdmin && activeTab === 'products',
  });

  const { data: adminGroceries } = useQuery({
    queryKey: ['adminGroceries', grocSearch],
    queryFn: async () =>
      (await api.get(`/admin/groceries?q=${encodeURIComponent(grocSearch)}`)).data.data.groceries,
    enabled: isAdmin && activeTab === 'groceries',
  });

  const { data: reviews } = useQuery({
    queryKey: ['adminReviews'],
    queryFn: async () => (await api.get('/admin/reviews')).data.data.reviews,
    enabled: isAdmin && activeTab === 'reviews',
  });

  const runJobMutation = useMutation({
    mutationFn: () => api.post('/admin/jobs/run-price-check'),
    onSuccess: () => {
      addToast('Price check cycle completed.', 'success');
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
    },
  });

  const seedMutation = useMutation({
    mutationFn: () => api.post('/admin/seed'),
    onSuccess: (res) => {
      addToast(`Seeded ${res.data.data?.upsertedCount || 0} products safely.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
    },
  });

  const sendInviteMutation = useMutation({
    mutationFn: (email) => api.post('/admin/invitations', { email }),
    onSuccess: () => {
      setInviteEmail('');
      addToast('Admin invitation email sent.', 'success');
      queryClient.invalidateQueries({ queryKey: ['adminInvitations'] });
    },
    onError: (err) => addToast(err.response?.data?.message || 'Failed to send invitation.', 'error'),
  });

  const revokeInviteMutation = useMutation({
    mutationFn: (id) => api.put(`/admin/invitations/${id}/revoke`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminInvitations'] }),
  });

  const deleteProductMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/products/${id}`),
    onSuccess: () => {
      addToast('Product deleted.', 'success');
      queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
    },
  });

  const deleteGroceryMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/groceries/${id}`),
    onSuccess: () => {
      addToast('Grocery item deleted.', 'success');
      queryClient.invalidateQueries({ queryKey: ['adminGroceries'] });
    },
  });

  const toggleUserMutation = useMutation({
    mutationFn: (id) => api.put(`/admin/users/${id}/toggle`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminUsers'] }),
  });

  const moderateReviewMutation = useMutation({
    mutationFn: ({ id, status }) => api.put(`/admin/reviews/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminReviews'] }),
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/reviews/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminReviews'] }),
  });

  if (!isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-rose-600">Admin Access Required</h1>
        <p className="text-sm text-slate-500 mt-2">
          You must be signed in with an ADMIN account to view this dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manage products, groceries, users, admin invitations, and moderation.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => seedMutation.mutate()}
            disabled={seedMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold"
          >
            <Database className="h-4 w-4" />
            Safe Re-Seed
          </button>
          <button
            onClick={() => runJobMutation.mutate()}
            disabled={runJobMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            Run Price Check
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'overview', label: 'Overview & Invitations' },
          { id: 'products', label: 'Product Management' },
          { id: 'groceries', label: 'Grocery Management' },
          { id: 'reviews', label: 'Review Moderation' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white dark:bg-emerald-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {overview && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total Users', val: overview.stats.totalUsers },
                { label: 'Active Users', val: overview.stats.activeUsers },
                { label: 'Products', val: overview.stats.totalProducts },
                { label: 'Tracked Items', val: overview.stats.trackedProducts },
                { label: 'API Logs', val: overview.stats.totalApiCalls },
                { label: 'Memory (MB)', val: overview.health.memoryMb },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                >
                  <div className="text-xs text-slate-500">{stat.label}</div>
                  <div className="text-xl font-bold mt-1">{stat.val}</div>
                </div>
              ))}
            </div>
          )}

          {/* Admin Invitations */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold">Admin Invitations (Email-Based)</h2>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (inviteEmail.trim()) sendInviteMutation.mutate(inviteEmail.trim());
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                required
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Enter user email to invite as Admin..."
                className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={sendInviteMutation.isPending}
                className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                {sendInviteMutation.isPending ? 'Sending...' : 'Send Admin Invitation'}
              </button>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(invitations || []).map((inv) => (
                <div key={inv._id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold">{inv.email}</span>
                    <span className="ml-2 rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 uppercase font-medium">
                      {inv.status}
                    </span>
                    <span className="text-slate-500 ml-2">
                      Expires: {new Date(inv.expiresAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      onClick={() => revokeInviteMutation.mutate(inv._id)}
                      className="text-rose-600 hover:underline font-semibold"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Users */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-base font-bold mb-4">User Management</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(users || []).map((u) => (
                <div key={u._id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-semibold">
                      {u.name} <span className="text-xs text-slate-500">({u.role})</span>
                    </div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </div>
                  <button
                    onClick={() => toggleUserMutation.mutate(u._id)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {u.isActive ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'products' && (
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold">Product Management</h2>
            <input
              type="text"
              value={prodSearch}
              onChange={(e) => setProdSearch(e.target.value)}
              placeholder="Search products..."
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Brand</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Price</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(adminProducts || []).map((p) => (
                  <tr key={p._id}>
                    <td className="py-2.5 pr-4 font-semibold">{p.name}</td>
                    <td className="py-2.5 pr-4">{p.brand}</td>
                    <td className="py-2.5 pr-4">{p.categorySlug}</td>
                    <td className="py-2.5 pr-4">{formatPrice(p.currentBestPrice, p.currency)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete ${p.name}?`)) {
                            deleteProductMutation.mutate(p._id);
                          }
                        }}
                        className="text-rose-600 p-1"
                        title="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'groceries' && (
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold">Grocery Management</h2>
            <input
              type="text"
              value={grocSearch}
              onChange={(e) => setGrocSearch(e.target.value)}
              placeholder="Search groceries..."
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase">
                <tr>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Brand</th>
                  <th className="py-2.5 pr-4">Quantity</th>
                  <th className="py-2.5 pr-4">Price</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(adminGroceries || []).map((g) => (
                  <tr key={g._id}>
                    <td className="py-2.5 pr-4 font-semibold">{g.name}</td>
                    <td className="py-2.5 pr-4">{g.brand}</td>
                    <td className="py-2.5 pr-4">
                      {g.quantity} {g.unit}
                    </td>
                    <td className="py-2.5 pr-4">{formatPrice(g.currentBestPrice, g.currency)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete ${g.name}?`)) {
                            deleteGroceryMutation.mutate(g._id);
                          }
                        }}
                        className="text-rose-600 p-1"
                        title="Delete grocery"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'reviews' && (
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-base font-bold mb-4">Review Moderation</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(reviews || []).map((rev) => (
              <div key={rev._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-semibold">
                    {rev.title} ({rev.rating}/5){' '}
                    <span className="ml-2 rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] uppercase">
                      {rev.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    By {rev.authorName} on {rev.productId?.name || 'Product'} | Reports: {rev.reportedCount}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => moderateReviewMutation.mutate({ id: rev._id, status: 'approved' })}
                    className="p-1.5 rounded bg-emerald-100 text-emerald-700"
                    title="Approve"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moderateReviewMutation.mutate({ id: rev._id, status: 'rejected' })}
                    className="p-1.5 rounded bg-amber-100 text-amber-700"
                    title="Reject"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteReviewMutation.mutate(rev._id)}
                    className="p-1.5 rounded bg-rose-100 text-rose-700"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
