const express = require('express');
const router = express.Router();
const PriceHistory = require('../models/PriceHistory');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.get('/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    const days = parseInt(req.query.days, 10) || 90;
    const storeId = req.query.storeId || null;

    const product = await Product.findById(productId).lean();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const filter = { productId, checkedAt: { $gte: since } };
    if (storeId) {
      filter.storeId = storeId;
    }

    const observations = await PriceHistory.find(filter)
      .populate('storeId', 'name slug')
      .sort({ checkedAt: 1 })
      .lean();

    const prices = observations.map((o) => o.price).filter((p) => typeof p === 'number');
    let lowest = null;
    let lowestDate = null;
    let highest = null;

    for (const obs of observations) {
      if (lowest === null || obs.price < lowest) {
        lowest = obs.price;
        lowestDate = obs.checkedAt;
      }
      if (highest === null || obs.price > highest) {
        highest = obs.price;
      }
    }

    const average = prices.length
      ? Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length)
      : product.currentBestPrice;
    const current = prices.length ? prices[prices.length - 1] : product.currentBestPrice;
    const first = prices.length ? prices[0] : current;
    const priceChange = current - first;
    const percentageChange = first > 0 ? Number(((priceChange / first) * 100).toFixed(2)) : 0;

    return sendSuccess(
      res,
      {
        productId,
        days,
        currency: product.currency || 'INR',
        stats: {
          lowestPrice: lowest ?? product.lowestPrice,
          lowestPriceDate: lowestDate,
          highestPrice: highest ?? product.highestPrice,
          averagePrice: average,
          currentPrice: current,
          priceChange,
          percentageChange,
          observationCount: observations.length,
        },
        history: observations.map((o) => ({
          id: o._id,
          price: o.price,
          currency: o.currency,
          availability: o.availability,
          checkedAt: o.checkedAt,
          storeName: o.storeId?.name || 'Store',
          storeSlug: o.storeId?.slug || '',
          dataSource: o.dataSource,
        })),
      },
      'Price history retrieved'
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
