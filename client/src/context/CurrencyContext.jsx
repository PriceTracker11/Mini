import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const CurrencyContext = createContext(null);

const CURRENCY_LOCALE_MAP = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AED: 'en-AE',
  JPY: 'ja-JP',
  CAD: 'en-CA',
  AUD: 'en-AU',
  SGD: 'en-SG',
};

export const CurrencyProvider = ({ children }) => {
  const [currency, setCurrencyState] = useState(
    () => localStorage.getItem('pricetrack_currency') || 'INR'
  );
  const [rates, setRates] = useState({ INR: 1 });
  const [rateTimestamp, setRateTimestamp] = useState(null);
  const [supportedCurrencies, setSupportedCurrencies] = useState([
    'INR', 'USD', 'EUR', 'GBP', 'AED', 'JPY', 'CAD', 'AUD', 'SGD',
  ]);

  useEffect(() => {
    const loadRates = async () => {
      try {
        const { data } = await api.get('/currency/rates');
        if (data.data?.rates) {
          setRates(data.data.rates);
          setRateTimestamp(data.data.fetchedAt);
          if (data.data.supportedCurrencies) {
            setSupportedCurrencies(data.data.supportedCurrencies);
          }
        }
      } catch (_err) {
        // fallback already initialized
      }
    };
    loadRates();
  }, []);

  const setCurrency = (code) => {
    setCurrencyState(code);
    localStorage.setItem('pricetrack_currency', code);
  };

  const convertAmount = (amountInInr, fromCurrency = 'INR', targetCurrency = currency) => {
    if (amountInInr === null || amountInInr === undefined || Number.isNaN(Number(amountInInr))) {
      return 0;
    }
    const fromRate = rates[fromCurrency] || 1;
    const toRate = rates[targetCurrency] || 1;
    const inInr = Number(amountInInr) / fromRate;
    return inInr * toRate;
  };

  const formatPrice = (amount, fromCurrency = 'INR', targetCurrency = currency) => {
    const converted = convertAmount(amount, fromCurrency, targetCurrency);
    const locale = CURRENCY_LOCALE_MAP[targetCurrency] || 'en-IN';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: targetCurrency,
      maximumFractionDigits: targetCurrency === 'JPY' || targetCurrency === 'INR' ? 0 : 2,
    }).format(converted);
  };

  const formatOriginalPrice = (amount, originalCurrency = 'INR') => {
    const locale = CURRENCY_LOCALE_MAP[originalCurrency] || 'en-IN';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: originalCurrency,
      maximumFractionDigits: originalCurrency === 'JPY' || originalCurrency === 'INR' ? 0 : 2,
    }).format(Number(amount || 0));
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        rates,
        rateTimestamp,
        supportedCurrencies,
        convertAmount,
        formatPrice,
        formatOriginalPrice,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
