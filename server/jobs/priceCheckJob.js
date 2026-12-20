const cron = require('node-cron');
const TrackedProduct = require('../models/TrackedProduct');
const PriceAlert = require('../models/PriceAlert');
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const PriceHistory = require('../models/PriceHistory');
const { getAdapter } = require('../adapters/adapterRegistry');
const { refreshProductLivePrices } = require('../services/liveUrlExtractor');
const { sendPriceNotification } = require('../notifications/notificationService');
const env = require('../config/env');
const logger = require('../utils/logger');

let cronTask = null;
let jobStatus = {
  enabled: env.enableCronJobs,
  schedule: env.priceCheckCron,
  lastRunAt: null,
  lastRunStatus: 'idle',
  lastCheckedCount: 0,
  lastAlertsTriggered: 0,
};

const runPriceCheckCycle = async () => {
  const startedAt = new Date();
  let checkedCount = 0;
  let alertsTriggered = 0;

  try {
    const tracked = await TrackedProduct.find({ isActive: true }).lean();
    const uniqueProductIds = [...new Set(tracked.map((t) => String(t.productId)))];

    for (const productId of uniqueProductIds) {
      const product = await Product.findById(productId);
      if (!product) continue;

      const previousBest = product.currentBestPrice;
      let minCurrentPrice = Infinity;

      if (product.isSampleData === false) {
        try {
          const refreshed = await refreshProductLivePrices(product._id);
          if (refreshed?.product?.currentBestPrice > 0) {
            minCurrentPrice = refreshed.product.currentBestPrice;
          }
        } catch (refreshErr) {
          logger.warn('Live price refresh failed in cron job', {
            productId: product._id,
            message: refreshErr.message,
          });
        }
      } else {
        const listings = await ProductListing.find({ productId: product._id }).populate('storeId');

        for (const listing of listings) {
          const storeSlug = listing.storeId?.slug || 'amazon-in';
          const adapter = getAdapter(storeSlug);
          if (adapter) {
            const normalized = await adapter.fetchProductListing(product, listing);
            listing.price = normalized.price;
            listing.lastUpdated = new Date();
            await listing.save();

            await PriceHistory.create({
              productId: product._id,
              storeId: listing.storeId._id || listing.storeId,
              price: normalized.price,
              currency: normalized.currency,
              availability: normalized.availability,
              checkedAt: new Date(),
              dataSource: normalized.dataSource,
            });
          }
          if (listing.price !== null && listing.price < minCurrentPrice) {
            minCurrentPrice = listing.price;
          }
        }
      }

      if (minCurrentPrice < Infinity) {
        product.currentBestPrice = minCurrentPrice;
        if (product.lowestPrice === 0 || minCurrentPrice < product.lowestPrice) {
          product.lowestPrice = minCurrentPrice;
        }
        if (minCurrentPrice > product.highestPrice) {
          product.highestPrice = minCurrentPrice;
        }
        await product.save();

        // Evaluate alerts for this product
        const alerts = await PriceAlert.find({ productId: product._id, isActive: true });
        for (const alert of alerts) {
          let shouldTrigger = false;
          let reason = '';

          if (alert.condition === 'target_reached' && alert.targetPrice && minCurrentPrice <= alert.targetPrice) {
            shouldTrigger = true;
            reason = `${product.name} reached your target price of ${alert.targetPrice} (now ${minCurrentPrice}).`;
          } else if (alert.condition === 'price_drop' && previousBest > 0 && minCurrentPrice < previousBest) {
            shouldTrigger = true;
            reason = `${product.name} dropped from ${previousBest} to ${minCurrentPrice}.`;
          } else if (alert.condition === 'historical_low' && minCurrentPrice <= product.lowestPrice) {
            shouldTrigger = true;
            reason = `${product.name} is at its lowest recorded price of ${minCurrentPrice}.`;
          } else if (alert.condition === 'price_increase' && previousBest > 0 && minCurrentPrice > previousBest * 1.05) {
            shouldTrigger = true;
            reason = `${product.name} increased by over 5% to ${minCurrentPrice}.`;
          }

          if (shouldTrigger) {
            const eventKey = `${alert._id}:${alert.condition}:${minCurrentPrice}:${new Date().toISOString().slice(0, 10)}`;
            const sent = await sendPriceNotification({
              userId: alert.userId,
              productId: product._id,
              alertId: alert._id,
              title: `Price Alert: ${product.name}`,
              message: reason,
              eventKey,
              channels: alert.channels,
              meta: { price: minCurrentPrice, condition: alert.condition },
            });
            if (sent) {
              alert.lastTriggeredAt = new Date();
              alert.lastTriggeredPrice = minCurrentPrice;
              alert.lastEventKey = eventKey;
              await alert.save();
              alertsTriggered += 1;
            }
          }
        }
      }

      await TrackedProduct.updateMany(
        { productId: product._id, isActive: true },
        { lastCheckedPrice: minCurrentPrice < Infinity ? minCurrentPrice : null, lastCheckedAt: new Date() }
      );
      checkedCount += 1;
    }

    jobStatus = {
      ...jobStatus,
      lastRunAt: startedAt,
      lastRunStatus: 'ok',
      lastCheckedCount: checkedCount,
      lastAlertsTriggered: alertsTriggered,
    };
    logger.info('Price check cycle completed', { checkedCount, alertsTriggered });
    return jobStatus;
  } catch (error) {
    jobStatus = {
      ...jobStatus,
      lastRunAt: startedAt,
      lastRunStatus: 'error',
    };
    logger.error('Price check cycle failed', { message: error.message });
    return jobStatus;
  }
};

const startPriceCheckCron = () => {
  if (!env.enableCronJobs || env.nodeEnv === 'test') {
    return null;
  }
  if (!cron.validate(env.priceCheckCron)) {
    logger.warn('Invalid PRICE_CHECK_CRON expression, skipping cron startup');
    return null;
  }
  cronTask = cron.schedule(env.priceCheckCron, () => {
    runPriceCheckCycle();
  });
  logger.info(`Node-cron price check scheduled: ${env.priceCheckCron}`);
  return cronTask;
};

const getJobStatus = () => jobStatus;

module.exports = {
  startPriceCheckCron,
  runPriceCheckCycle,
  getJobStatus,
};
