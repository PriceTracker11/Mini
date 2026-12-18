const axios = require('axios');
const ApiLog = require('../models/ApiLog');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class BaseStoreAdapter {
  constructor({ storeSlug, storeName, timeoutMs = 6000, maxRetries = 2 }) {
    this.storeSlug = storeSlug;
    this.storeName = storeName;
    this.timeoutMs = timeoutMs;
    this.maxRetries = maxRetries;
    this.lastRequestAt = 0;
    this.minIntervalMs = 250;
  }

  async logApiCall(endpoint, status, responseTimeMs, errorMessage = '', meta = {}) {
    try {
      await ApiLog.create({
        provider: this.storeSlug,
        endpoint,
        status,
        responseTimeMs,
        errorMessage,
        meta,
      });
    } catch (_err) {
      // Logging must never break application flow
    }
  }

  async requestWithRetry(requestFn, endpoint = 'fetch') {
    const now = Date.now();
    const wait = this.minIntervalMs - (now - this.lastRequestAt);
    if (wait > 0) {
      await sleep(wait);
    }
    this.lastRequestAt = Date.now();

    let attempt = 0;
    while (attempt <= this.maxRetries) {
      const startedAt = Date.now();
      try {
        const result = await requestFn();
        await this.logApiCall(endpoint, 'success', Date.now() - startedAt);
        return result;
      } catch (error) {
        const elapsed = Date.now() - startedAt;
        const isTimeout = error.code === 'ECONNABORTED';
        const isRateLimit = error.response && error.response.status === 429;
        const status = isRateLimit ? 'rate_limited' : isTimeout ? 'timeout' : 'failure';

        await this.logApiCall(endpoint, status, elapsed, error.message);

        if (attempt === this.maxRetries) {
          throw error;
        }
        const backoffMs = Math.pow(2, attempt) * 400;
        await sleep(backoffMs);
        attempt += 1;
      }
    }
  }

  async httpGet(url, config = {}) {
    return this.requestWithRetry(
      () => axios.get(url, { timeout: this.timeoutMs, ...config }),
      url
    );
  }

  normalizeListing(raw) {
    const mrp = Number(raw.mrp || raw.price || 0);
    const price = Number(raw.price || mrp || 0);
    const discount = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

    return {
      productId: raw.productId || null,
      storeId: raw.storeId || null,
      storeName: this.storeName,
      productName: raw.productName || '',
      modelNumber: raw.modelNumber || '',
      price,
      mrp,
      discount,
      currency: raw.currency || 'INR',
      imageUrl: raw.imageUrl || '',
      productUrl: raw.productUrl || '',
      sellerName: raw.sellerName || 'Authorized Seller',
      availability: raw.availability || 'in_stock',
      rating: raw.rating !== undefined ? raw.rating : null,
      lastUpdated: raw.lastUpdated || new Date(),
      dataSource: raw.dataSource || `sample-${this.storeSlug}`,
      isSampleData: raw.isSampleData !== undefined ? raw.isSampleData : true,
    };
  }
}

module.exports = BaseStoreAdapter;
