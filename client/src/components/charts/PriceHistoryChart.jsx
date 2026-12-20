import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../../services/api';
import { useCurrency } from '../../context/CurrencyContext';

const RANGES = [
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: '180D', days: 180 },
  { label: '1Y', days: 365 },
];

export const PriceHistoryChart = ({ productId }) => {
  const [days, setDays] = useState(90);
  const { formatPrice, convertAmount, currency } = useCurrency();

  const { data, isLoading } = useQuery({
    queryKey: ['priceHistory', productId, days],
    queryFn: async () => {
      const res = await api.get(`/price-history/${productId}?days=${days}`);
      return res.data.data;
    },
    enabled: Boolean(productId),
  });

  const stats = data?.stats;
  const chartData = (data?.history || []).map((item) => ({
    date: new Date(item.checkedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
    price: Math.round(convertAmount(item.price, item.currency || 'INR')),
    rawPrice: item.price,
    store: item.storeName,
  }));

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Price History ({days} Days)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Timestamped observations across tracked stores ({currency})
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                days === r.days
                  ? 'bg-slate-900 text-white dark:bg-emerald-600'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Lowest Recorded</div>
            <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {formatPrice(stats.lowestPrice, data.currency)}
            </div>
          </div>
          <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Highest Recorded</div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatPrice(stats.highestPrice, data.currency)}
            </div>
          </div>
          <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Average Price</div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatPrice(stats.averagePrice, data.currency)}
            </div>
          </div>
          <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Period Change</div>
            {stats.observationCount >= 2 ? (
              <div
                className={`text-sm font-bold mt-0.5 ${
                  stats.percentageChange <= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {stats.percentageChange > 0 ? '+' : ''}
                {stats.percentageChange}%
              </div>
            ) : (
              <div className="text-xs font-medium text-slate-500 mt-1">
                Insufficient data ({stats.observationCount || 0} obs)
              </div>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="h-64 rounded-md bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : chartData.length === 0 ? (
        <div className="h-48 flex items-center justify-center text-sm text-slate-500">
          No historical observations recorded for this period yet.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke="#059669"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#priceFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
