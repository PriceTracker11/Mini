import { AlertTriangle, Inbox } from 'lucide-react';

export const ProductGridSkeleton = ({ count = 4 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 animate-pulse"
      >
        <div className="h-40 rounded-md bg-slate-200 dark:bg-slate-800 mb-4" />
        <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-800 rounded mb-2" />
        <div className="h-5 w-4/5 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
        <div className="h-6 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
      </div>
    ))}
  </div>
);

export const EmptyState = ({ title = 'No items found', description = '', action = null }) => (
  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-10 text-center">
    <Inbox className="h-10 w-10 text-slate-400 mx-auto mb-3" />
    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    {description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({ message = 'Something went wrong while loading data.', onRetry = null }) => (
  <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-6 text-center">
    <AlertTriangle className="h-8 w-8 text-rose-600 mx-auto mb-2" />
    <p className="text-sm font-medium text-rose-900 dark:text-rose-200">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-3 px-4 py-2 text-sm font-medium rounded-md bg-rose-600 text-white hover:bg-rose-700 transition-colors"
      >
        Try Again
      </button>
    )}
  </div>
);
