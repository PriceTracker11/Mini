import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const PasswordInput = ({ value, onChange, placeholder, required = true, minLength, label }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      {label && <label className="block text-xs font-semibold mb-1">{label}</label>}
      <div className="relative">
        <input
          required={required}
          type={visible ? 'text' : 'password'}
          minLength={minLength}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-3 pr-10 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
};

export const LoginPage = () => {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      addToast('Signed in successfully.', 'success');
      navigate('/');
    } catch (err) {
      addToast(err.response?.data?.message || 'Sign in failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold">Sign in to PriceTrack</h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter your registered email and password to access your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-slate-900 dark:bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Link to="/forgot-password" className="hover:underline">
            Forgot password?
          </Link>
          <Link to="/register" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage = () => {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(form);
      addToast('Account created successfully.', 'success');
      navigate('/');
    } catch (err) {
      addToast(err.response?.data?.message || 'Registration failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <h1 className="text-xl font-bold">Create PriceTrack Account</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              required
              type="text"
              minLength={2}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <PasswordInput
            label="Password"
            minLength={6}
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-slate-900 dark:bg-emerald-600 py-2.5 text-sm font-semibold text-white"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <div className="text-xs text-center text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export const ForgotPasswordPage = () => {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token') || '';
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(urlToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(urlToken ? 'reset' : 'request');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (urlToken) {
      api
        .get(`/auth/verify-reset-token/${encodeURIComponent(urlToken)}`)
        .catch(() => addToast('Reset link is invalid or expired.', 'error'));
    }
  }, [urlToken]);

  const requestReset = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setStatusMessage(res.data.message);
      if (res.data.data?.emailSent) {
        addToast('Password reset email sent. Check your inbox.', 'success');
      } else {
        addToast(res.data.message, 'info');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Request failed.', 'error');
    }
  };

  const confirmReset = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      addToast('Passwords do not match.', 'error');
      return;
    }
    try {
      await api.post('/auth/reset-password', { token, password: newPassword });
      addToast('Password reset complete. You can now sign in.', 'success');
      navigate('/login');
    } catch (err) {
      addToast(err.response?.data?.message || 'Reset failed.', 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h1 className="text-xl font-bold">Reset Password</h1>
        {step === 'request' ? (
          <form onSubmit={requestReset} className="space-y-4">
            <input
              required
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full rounded-md bg-slate-900 dark:bg-emerald-600 py-2 text-sm font-semibold text-white">
              Send Reset Link
            </button>
            {statusMessage && (
              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-3 rounded">
                {statusMessage}
              </p>
            )}
          </form>
        ) : (
          <form onSubmit={confirmReset} className="space-y-4">
            <input
              required
              placeholder="Reset Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <PasswordInput
              label="New Password"
              minLength={6}
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <PasswordInput
              label="Confirm Password"
              minLength={6}
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button type="submit" className="w-full rounded-md bg-emerald-600 py-2 text-sm font-semibold text-white">
              Reset Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const AcceptAdminInvitePage = () => {
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [inviteInfo, setInviteInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('Missing invitation token.');
      return;
    }
    api
      .get(`/auth/verify-admin-invite/${encodeURIComponent(token)}`)
      .then((res) => setInviteInfo(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Invalid or expired invitation.'));
  }, [token]);

  const handleAccept = async () => {
    try {
      await api.post('/auth/accept-admin-invite', { token });
      addToast('You are now a PriceTrack Admin.', 'success');
      navigate('/admin');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not accept invitation.', 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h1 className="text-xl font-bold">Admin Invitation</h1>
        {error ? (
          <p className="text-sm text-rose-600">{error}</p>
        ) : inviteInfo ? (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              You have been invited to become an administrator for <strong>{inviteInfo.email}</strong>.
            </p>
            {isAuthenticated ? (
              <button
                onClick={handleAccept}
                className="w-full rounded-md bg-emerald-600 py-2.5 text-sm font-semibold text-white"
              >
                Accept Admin Invitation
              </button>
            ) : (
              <Link
                to="/login"
                className="block text-center w-full rounded-md bg-slate-900 py-2.5 text-sm font-semibold text-white"
              >
                Sign In to Accept Invitation
              </Link>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Verifying invitation...</p>
        )}
      </div>
    </div>
  );
};
