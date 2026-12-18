const axios = require('axios');
const ExchangeRate = require('../models/ExchangeRate');
const env = require('../config/env');
const logger = require('../utils/logger');

const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'JPY', 'CAD', 'AUD', 'SGD'];

// Fallback reference rates relative to 1 INR when external API is unreachable
const FALLBACK_INR_RATES = {
  INR: 1,
  USD: 0.0119,
  EUR: 0.011,
  GBP: 0.0094,
  AED: 0.0437,
  JPY: 1.81,
  CAD: 0.0166,
  AUD: 0.0183,
  SGD: 0.0159,
};

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

const refreshExchangeRates = async () => {
  try {
    const response = await axios.get(env.exchangeRateApiUrl, { timeout: 6000 });
    const rawRates = response.data && response.data.rates;
    if (!rawRates) {
      throw new Error('Exchange rate API returned empty rates');
    }

    const filteredRates = {};
    for (const code of SUPPORTED_CURRENCIES) {
      if (typeof rawRates[code] === 'number') {
        filteredRates[code] = rawRates[code];
      } else {
        filteredRates[code] = FALLBACK_INR_RATES[code];
      }
    }

    const updated = await ExchangeRate.findOneAndUpdate(
      { baseCurrency: 'INR' },
      {
        baseCurrency: 'INR',
        rates: filteredRates,
        provider: 'open-er-api',
        fetchedAt: new Date(),
      },
      { upsert: true, new: true }
    );
    return updated;
  } catch (error) {
    logger.warn('Exchange rate fetch failed, using cached or fallback rates', {
      message: error.message,
    });
    const existing = await ExchangeRate.findOne({ baseCurrency: 'INR' });
    if (existing) {
      return existing;
    }
    return ExchangeRate.findOneAndUpdate(
      { baseCurrency: 'INR' },
      {
        baseCurrency: 'INR',
        rates: FALLBACK_INR_RATES,
        provider: 'reference-fallback',
        fetchedAt: new Date(),
      },
      { upsert: true, new: true }
    );
  }
};

const getExchangeRates = async () => {
  let doc = await ExchangeRate.findOne({ baseCurrency: 'INR' });
  if (!doc || Date.now() - new Date(doc.fetchedAt).getTime() > CACHE_TTL_MS) {
    doc = await refreshExchangeRates();
  }
  const ratesObj = doc.rates instanceof Map ? Object.fromEntries(doc.rates) : doc.rates;
  return {
    baseCurrency: doc.baseCurrency,
    rates: ratesObj,
    provider: doc.provider,
    fetchedAt: doc.fetchedAt,
    supportedCurrencies: SUPPORTED_CURRENCIES,
  };
};

const convertPrice = async (amount, fromCurrency = 'INR', toCurrency = 'INR') => {
  const from = (fromCurrency || 'INR').toUpperCase();
  const to = (toCurrency || 'INR').toUpperCase();

  if (from === to) {
    return {
      originalAmount: amount,
      originalCurrency: from,
      convertedAmount: Number(amount.toFixed(2)),
      targetCurrency: to,
      exchangeRate: 1,
      rateTimestamp: new Date(),
    };
  }

  const { rates, fetchedAt } = await getExchangeRates();
  const fromRate = rates[from] || 1;
  const toRate = rates[to] || 1;

  // Convert from -> INR -> to
  const inInr = amount / fromRate;
  const converted = inInr * toRate;
  const effectiveRate = toRate / fromRate;

  return {
    originalAmount: amount,
    originalCurrency: from,
    convertedAmount: Number(converted.toFixed(to === 'JPY' ? 0 : 2)),
    targetCurrency: to,
    exchangeRate: Number(effectiveRate.toFixed(6)),
    rateTimestamp: fetchedAt,
  };
};

module.exports = {
  SUPPORTED_CURRENCIES,
  getExchangeRates,
  refreshExchangeRates,
  convertPrice,
};
