/**
 * Calculates Smart Deal Score (0-100) and Price Prediction from historical price observations.
 * Clearly marks outputs as statistical estimates, not guarantees.
 */
const calculateDealScore = ({ currentPrice, listings = [], priceHistory = [], bestCouponDiscount = 0 }) => {
  if (!currentPrice || currentPrice <= 0) {
    return {
      score: 0,
      label: 'Insufficient Data',
      isUnusuallyLow: false,
      misleadingMrpWarning: false,
      reasons: ['No active price data available.'],
      disclaimer: 'Deal scores are statistical estimates based on available observations, not guarantees.',
    };
  }

  const prices = priceHistory.map((h) => h.price).filter((p) => typeof p === 'number' && p > 0);
  const historicalMin = prices.length ? Math.min(...prices) : currentPrice;
  const historicalMax = prices.length ? Math.max(...prices) : currentPrice;
  const historicalAvg = prices.length
    ? prices.reduce((sum, p) => sum + p, 0) / prices.length
    : currentPrice;

  const effectivePrice = Math.max(0, currentPrice - bestCouponDiscount);
  let score = 50;
  const reasons = [];

  // 1. Comparison against historical average
  if (prices.length >= 2) {
    const pctBelowAvg = ((historicalAvg - effectivePrice) / historicalAvg) * 100;
    if (pctBelowAvg >= 15) {
      score += 25;
      reasons.push(`Current effective price is ${pctBelowAvg.toFixed(1)}% below historical average.`);
    } else if (pctBelowAvg >= 5) {
      score += 14;
      reasons.push(`Current effective price is ${pctBelowAvg.toFixed(1)}% below historical average.`);
    } else if (pctBelowAvg < -5) {
      score -= 15;
      reasons.push(`Price is ${Math.abs(pctBelowAvg).toFixed(1)}% above historical average.`);
    }
  } else {
    reasons.push('Limited historical observations; score relies primarily on current store listings.');
  }

  // 2. Proximity to historical minimum
  const isUnusuallyLow = prices.length >= 5 && effectivePrice <= historicalMin * 1.02;
  if (isUnusuallyLow) {
    score += 15;
    reasons.push('Matches or beats the lowest recorded price in tracked history.');
  }

  // 3. MRP vs Historical Max check (detects inflated MRP discounts)
  const topListing = listings[0];
  let misleadingMrpWarning = false;
  if (topListing && topListing.mrp > 0) {
    const mrpDiscount = ((topListing.mrp - currentPrice) / topListing.mrp) * 100;
    if (prices.length >= 5 && currentPrice >= historicalAvg * 0.98 && mrpDiscount >= 30) {
      misleadingMrpWarning = true;
      score -= 10;
      reasons.push(
        `Advertised ${mrpDiscount.toFixed(0)}% MRP discount, but current price is near the usual selling average.`
      );
    } else if (mrpDiscount >= 20) {
      score += 6;
      reasons.push(`${mrpDiscount.toFixed(0)}% off listed MRP.`);
    }
  }

  // 4. Coupon & free delivery bonus
  if (bestCouponDiscount > 0) {
    score += 5;
    reasons.push('Eligible coupon further lowers the effective price.');
  }
  if (topListing && (topListing.deliveryCharge || 0) === 0) {
    score += 4;
    reasons.push('Free delivery available on best listing.');
  }

  const clampedScore = Math.max(5, Math.min(98, Math.round(score)));
  let label = 'Fair Price';
  if (clampedScore >= 80) label = 'Excellent Deal';
  else if (clampedScore >= 65) label = 'Good Deal';
  else if (clampedScore < 40) label = 'Wait Recommended';

  return {
    score: clampedScore,
    label,
    isUnusuallyLow,
    misleadingMrpWarning,
    historicalMin: Math.round(historicalMin),
    historicalMax: Math.round(historicalMax),
    historicalAvg: Math.round(historicalAvg),
    reasons,
    disclaimer: 'Deal scores are statistical estimates based on available observations, not guarantees.',
  };
};

const predictPriceTrend = (priceHistory = []) => {
  const sorted = [...priceHistory]
    .filter((p) => typeof p.price === 'number' && p.price > 0)
    .sort((a, b) => new Date(a.checkedAt) - new Date(b.checkedAt));

  if (sorted.length < 7) {
    return {
      available: false,
      message: 'Insufficient historical data (minimum 7 observations required for statistical trend).',
      direction: 'unknown',
      recommendation: 'Track this product to collect more price observations.',
      confidence: null,
    };
  }

  const n = sorted.length;
  const prices = sorted.map((s) => s.price);
  const currentPrice = prices[n - 1];
  const mean = prices.reduce((a, b) => a + b, 0) / n;

  // Simple linear regression on index 0..n-1
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i += 1) {
    sumX += i;
    sumY += prices[i];
    sumXY += i * prices[i];
    sumXX += i * i;
  }
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1);
  const variance = prices.reduce((acc, p) => acc + Math.pow(p - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  const relativeSlope = (slope / (mean || 1)) * 100;
  let direction = 'stable';
  if (relativeSlope < -0.3) direction = 'downward';
  else if (relativeSlope > 0.3) direction = 'upward';

  const expectedLow = Math.max(1, Math.round(currentPrice + slope * 3 - stdDev * 0.6));
  const expectedHigh = Math.round(currentPrice + slope * 3 + stdDev * 0.6);

  const minRecorded = Math.min(...prices);
  let recommendation = 'Price is relatively stable. Buying now or setting a small target alert are both reasonable.';
  if (direction === 'downward') {
    recommendation = 'Recent trend is downward; waiting a few days or setting a price alert may yield a lower price.';
  } else if (currentPrice <= minRecorded * 1.03) {
    recommendation = 'Price is near its lowest recorded level. Good time to buy if you need the product.';
  } else if (direction === 'upward') {
    recommendation = 'Recent trend is upward; consider buying before further increases or check alternative stores.';
  }

  // Statistical confidence based on sample size & low relative variance
  const cv = stdDev / (mean || 1);
  const confidenceScore = Math.max(30, Math.min(85, Math.round((1 - Math.min(cv, 0.5)) * 75 + Math.min(n, 30) * 0.5)));

  return {
    available: true,
    direction,
    expectedRange: {
      low: expectedLow,
      high: expectedHigh,
    },
    currentPrice,
    averagePrice: Math.round(mean),
    observationsUsed: n,
    confidence: confidenceScore,
    recommendation,
    disclaimer: 'Statistical trend estimate only; future retailer prices are not guaranteed.',
  };
};

module.exports = {
  calculateDealScore,
  predictPriceTrend,
};
