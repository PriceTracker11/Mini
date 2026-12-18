import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TrendingUp } from 'lucide-react';

export const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-2">
              <span className="h-7 w-7 rounded-md bg-slate-900 dark:bg-emerald-600 flex items-center justify-center text-emerald-400 dark:text-white">
                <TrendingUp className="h-4 w-4" />
              </span>
              <span className="text-base font-bold text-slate-900 dark:text-white">PriceTrack</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              {t('tagline')}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-3">
              {t('footer.disclaimer')}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/explore" className="hover:text-slate-900 dark:hover:text-white">Explore Products</Link></li>
              <li><Link to="/compare" className="hover:text-slate-900 dark:hover:text-white">Compare Specifications</Link></li>
              <li><Link to="/deals" className="hover:text-slate-900 dark:hover:text-white">Community Deals</Link></li>
              <li><Link to="/coupons" className="hover:text-slate-900 dark:hover:text-white">Coupon Finder</Link></li>
              <li><Link to="/grocery" className="hover:text-slate-900 dark:hover:text-white">Grocery Comparison</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3">
              Legal & Account
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">{t('footer.privacy')}</Link></li>
              <li><Link to="/terms" className="hover:text-slate-900 dark:hover:text-white">{t('footer.terms')}</Link></li>
              <li><Link to="/wishlist" className="hover:text-slate-900 dark:hover:text-white">Wishlist & Alerts</Link></li>
              <li><Link to="/analytics" className="hover:text-slate-900 dark:hover:text-white">Spend Lens</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Copyright {new Date().getFullYear()} PriceTrack. All rights reserved.</span>
          <span>MERN Stack Full-Stack Engineering Project</span>
        </div>
      </div>
    </footer>
  );
};
