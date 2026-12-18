import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Bell,
  Sun,
  Moon,
  User,
  LogOut,
  TrendingUp,
  Menu,
  X,
  Shield,
  ShoppingCart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';

export const Navbar = () => {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated, isAdmin, logout, unreadCount, notifications, markAllRead, markOneRead } = useAuth();
  const { currency, setCurrency, supportedCurrencies, formatPrice } = useCurrency();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length < 2) {
        setSuggestions([]);
        return;
      }
      try {
        const { data } = await api.get(`/products/suggestions?q=${encodeURIComponent(searchQuery.trim())}`);
        setSuggestions(data.data?.suggestions || []);
      } catch (_err) {
        setSuggestions([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleLanguageChange = async (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('pricetrack_lang', lang);
    if (isAuthenticated) {
      try {
        await api.put('/auth/profile', { preferences: { language: lang } });
      } catch (_err) {
        // ignore
      }
    }
  };

  const handleCurrencyChange = async (code) => {
    setCurrency(code);
    if (isAuthenticated) {
      try {
        await api.put('/auth/profile', { preferences: { currency: code } });
      } catch (_err) {
        // ignore
      }
    }
  };

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/explore', label: t('nav.explore') },
    { to: '/compare', label: t('nav.compare') },
    { to: '/price-history', label: t('nav.history') },
    { to: '/deals', label: t('nav.deals') },
    { to: '/coupons', label: t('nav.coupons') },
    { to: '/reviews', label: t('nav.reviews') },
    { to: '/grocery', label: t('nav.grocery') },
    { to: '/wishlist', label: t('nav.wishlist') },
    { to: '/analytics', label: t('nav.analytics') },
    { to: '/ai-assistant', label: t('nav.ai') },
    { to: '/profile', label: t('nav.profile') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="h-8 w-8 rounded-md bg-slate-900 dark:bg-emerald-600 flex items-center justify-center text-emerald-400 dark:text-white">
              <TrendingUp className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              PriceTrack
            </span>
          </Link>

          <div className="relative flex-1 max-w-xl hidden md:block">
            <form onSubmit={handleSearchSubmit} className="flex">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full rounded-l-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>
              <button
                type="submit"
                className="rounded-r-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors"
              >
                {t('hero.searchBtn')}
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg z-50 divide-y divide-slate-100 dark:divide-slate-800">
                {suggestions.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    onMouseDown={() => {
                      setShowSuggestions(false);
                      navigate(`/products/${item._id}`);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.brand} | {item.modelNumber}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatPrice(item.currentBestPrice, 'INR')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select language"
              value={i18n.language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="te">TE</option>
            </select>

            <select
              aria-label="Select currency"
              value={currency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              {supportedCurrencies.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/cart"
              aria-label="Smart Cart"
              className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ShoppingCart className="h-4 w-4" />
            </Link>

            {isAuthenticated ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications((prev) => !prev)}
                    aria-label="Notifications"
                    className="relative p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded bg-rose-600 text-[10px] font-bold text-white flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-3 z-50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Price Notifications
                        </span>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllRead}
                            className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {notifications.length === 0 ? (
                          <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                        ) : (
                          notifications.slice(0, 10).map((n) => (
                            <button
                              key={n._id}
                              type="button"
                              onClick={() => {
                                if (!n.isRead) markOneRead(n._id);
                                setShowNotifications(false);
                                if (n.productId) {
                                  navigate(`/products/${n.productId}`);
                                }
                              }}
                              className={`w-full text-left py-2.5 px-1.5 rounded text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                                !n.isRead ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="font-semibold text-slate-800 dark:text-slate-200">
                                  {n.title}
                                </div>
                                {!n.isRead && (
                                  <span className="mt-1 h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                                )}
                              </div>
                              <div className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                                {n.message}
                              </div>
                              {n.meta?.previousPrice > 0 && n.meta?.price !== undefined && (
                                <div className="mt-1 flex items-center gap-2 text-[11px] font-medium">
                                  <span className="line-through text-slate-400">
                                    ₹{Number(n.meta.previousPrice).toLocaleString('en-IN')}
                                  </span>
                                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                                    ₹{Number(n.meta.price).toLocaleString('en-IN')}
                                  </span>
                                  {n.meta.difference > 0 && (
                                    <span className="rounded bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 text-[10px] text-emerald-800 dark:text-emerald-300">
                                      {n.meta.price < n.meta.previousPrice ? 'Save' : 'Diff'} ₹
                                      {Number(n.meta.difference).toLocaleString('en-IN')}
                                    </span>
                                  )}
                                </div>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="hidden sm:inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    {t('nav.admin')}
                  </Link>
                )}

                <Link
                  to="/profile"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[90px] truncate">{user?.name}</span>
                </Link>

                <button
                  onClick={async () => {
                    await logout();
                    navigate('/', { replace: true });
                  }}
                  aria-label="Sign out"
                  className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-slate-900 dark:bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-md border border-slate-200 dark:border-slate-700"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Desktop navigation strip */}
        <nav className="hidden lg:flex items-center gap-1 pb-2 overflow-x-auto">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-emerald-600'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <form onSubmit={handleSearchSubmit} className="flex mb-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('hero.searchPlaceholder')}
                className="flex-1 rounded-l-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-r-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white">
                {t('hero.searchBtn')}
              </button>
            </form>
            <div className="grid grid-cols-2 gap-1.5">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-xs font-medium ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
            {!isAuthenticated && (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center rounded-md border border-slate-300 py-2 text-xs font-semibold"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center rounded-md bg-slate-900 py-2 text-xs font-semibold text-white"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
