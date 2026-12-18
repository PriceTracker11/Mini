import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const ProfilePage = () => {
  const { user, isAuthenticated, updateUserState } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState(user?.name || '');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [locForm, setLocForm] = useState({ label: 'Home', pincode: '', city: '', state: '' });

  const { data: locations } = useQuery({
    queryKey: ['userLocations'],
    queryFn: async () => (await api.get('/locations')).data.data.locations,
    enabled: isAuthenticated,
  });

  const updateProfileMutation = useMutation({
    mutationFn: (payload) => api.put('/auth/profile', payload),
    onSuccess: (res) => {
      updateUserState(res.data.data.user);
      addToast('Profile updated.', 'success');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Update failed.', 'error'),
  });

  const changePasswordMutation = useMutation({
    mutationFn: (payload) => api.put('/auth/change-password', payload),
    onSuccess: () => {
      setPasswords({ currentPassword: '', newPassword: '' });
      addToast('Password changed.', 'success');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Password change failed.', 'error'),
  });

  const addLocationMutation = useMutation({
    mutationFn: (payload) => api.post('/locations', payload),
    onSuccess: () => {
      setLocForm({ label: 'Home', pincode: '', city: '', state: '' });
      queryClient.invalidateQueries({ queryKey: ['userLocations'] });
      addToast('Delivery location saved.', 'success');
    },
  });

  const deleteLocationMutation = useMutation({
    mutationFn: (id) => api.delete(`/locations/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['userLocations'] }),
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">User Profile</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Sign in to manage your profile, password, preferences, and saved delivery PIN codes.
        </p>
        <Link to="/login" className="rounded-md bg-slate-900 dark:bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile & Preferences</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfileMutation.mutate({ name });
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <h2 className="text-base font-bold">Account Details</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm text-slate-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Save Profile
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            changePasswordMutation.mutate(passwords);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <h2 className="text-base font-bold">Change Password</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Current Password</label>
            <input
              required
              type="password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">New Password</label>
            <input
              required
              type="password"
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Update Password
          </button>
        </form>
      </div>

      {/* Saved Delivery Locations */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold">Saved Delivery Locations</h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addLocationMutation.mutate(locForm);
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
        >
          <input
            required
            placeholder="Label (Home, Office)"
            value={locForm.label}
            onChange={(e) => setLocForm((f) => ({ ...f, label: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="PIN Code"
            value={locForm.pincode}
            onChange={(e) => setLocForm((f) => ({ ...f, pincode: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            placeholder="City"
            value={locForm.city}
            onChange={(e) => setLocForm((f) => ({ ...f, city: e.target.value }))}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Save Location
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(locations || []).map((loc) => (
            <div key={loc._id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold">{loc.label}</span>
                <span className="text-slate-500 ml-2">
                  PIN: {loc.pincode} {loc.city && `| ${loc.city}`}
                </span>
                {loc.isDefault && (
                  <span className="ml-2 rounded bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Default
                  </span>
                )}
              </div>
              <button onClick={() => deleteLocationMutation.mutate(loc._id)} className="text-rose-600 p-1">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
