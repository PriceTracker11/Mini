const currencyService = require('../services/currencyService');
const { sendSuccess } = require('../utils/apiResponse');

const getRates = async (_req, res, next) => {
  try {
    const data = await currencyService.getExchangeRates();
    return sendSuccess(res, data, 'Exchange rates retrieved');
  } catch (error) {
    next(error);
  }
};

const convert = async (req, res, next) => {
  try {
    const amount = parseFloat(req.query.amount || '0');
    const from = req.query.from || 'INR';
    const to = req.query.to || 'INR';
    const result = await currencyService.convertPrice(amount, from, to);
    return sendSuccess(res, result, 'Currency converted');
  } catch (error) {
    next(error);
  }
};

const refresh = async (_req, res, next) => {
  try {
    await currencyService.refreshExchangeRates();
    const data = await currencyService.getExchangeRates();
    return sendSuccess(res, data, 'Exchange rates refreshed');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRates,
  convert,
  refresh,
};
