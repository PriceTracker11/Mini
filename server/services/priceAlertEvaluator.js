const PriceAlert = require('../models/PriceAlert');
const Wishlist = require('../models/Wishlist');
const TrackedProduct = require('../models/TrackedProduct');
const { sendPriceNotification } = require('../notifications/notificationService');

const formatAmount = (amount, currency = 'INR') => {
  const num = Number(amount || 0);
  if (currency === 'INR') {
    return `₹${num.toLocaleString('en-IN')}`;
  }
  return `${currency} ${num.toLocaleString('en-US')}`;
};

/**
 * Evaluates active PriceAlerts, Wishlist (watchlist) items, and TrackedProducts
 * when a product's price changes, and dispatches in-app / email notifications.
 */
const evaluateAndNotifyPriceChange = async ({
  product,
  previousBestPrice,
  newBestPrice,
  source = 'admin',
}) => {
  if (!product || newBestPrice === undefined || newBestPrice === null) {
    return { notificationsSent: 0 };
  }

  const prevPrice = Number(previousBestPrice || 0);
  const currPrice = Number(newBestPrice);
  const difference = Math.abs(prevPrice - currPrice);
  const currency = product.currency || 'INR';
  const notifiedUserIds = new Set();
  let notificationsSent = 0;

  const eventScope = source === 'admin' ? `admin:${prevPrice}->${currPrice}` : `${source}:${new Date().toISOString().slice(0, 10)}:${currPrice}`;

  // 1. Evaluate explicit PriceAlerts
  const alerts = await PriceAlert.find({ productId: product._id, isActive: true });
  for (const alert of alerts) {
    let shouldTrigger = false;
    let reason = '';

    if (alert.condition === 'target_reached' && alert.targetPrice && currPrice <= alert.targetPrice) {
      shouldTrigger = true;
      reason =
        prevPrice > 0 && prevPrice !== currPrice
          ? `${product.name} reached your target price of ${formatAmount(alert.targetPrice, currency)} — dropped from ${formatAmount(prevPrice, currency)} to ${formatAmount(currPrice, currency)} (${formatAmount(difference, currency)} lower).`
          : `${product.name} reached your target price of ${formatAmount(alert.targetPrice, currency)} (now ${formatAmount(currPrice, currency)}).`;
    } else if (alert.condition === 'price_drop' && prevPrice > 0 && currPrice < prevPrice) {
      shouldTrigger = true;
      reason = `${product.name} dropped from ${formatAmount(prevPrice, currency)} to ${formatAmount(currPrice, currency)} (${formatAmount(difference, currency)} lower).`;
    } else if (alert.condition === 'historical_low' && currPrice <= product.lowestPrice) {
      shouldTrigger = true;
      reason = `${product.name} is at its lowest recorded price of ${formatAmount(currPrice, currency)} (was ${formatAmount(prevPrice, currency)}).`;
    } else if (alert.condition === 'price_increase' && prevPrice > 0 && currPrice > prevPrice * 1.05) {
      shouldTrigger = true;
      reason = `${product.name} increased from ${formatAmount(prevPrice, currency)} to ${formatAmount(currPrice, currency)} (+${formatAmount(difference, currency)}).`;
    }

    if (shouldTrigger) {
      const eventKey = `${eventScope}:alert:${alert._id}:${alert.condition}`;
      const sent = await sendPriceNotification({
        userId: alert.userId,
        productId: product._id,
        alertId: alert._id,
        title: `Price Alert: ${product.name}`,
        message: reason,
        eventKey,
        channels: alert.channels,
        meta: {
          productName: product.name,
          price: currPrice,
          previousPrice: prevPrice,
          difference,
          currency,
          condition: alert.condition,
          source,
        },
      });
      if (sent) {
        alert.lastTriggeredAt = new Date();
        alert.lastTriggeredPrice = currPrice;
        alert.lastEventKey = eventKey;
        await alert.save();
        notifiedUserIds.add(String(alert.userId));
        notificationsSent += 1;
      }
    }
  }

  // 2. Evaluate Watchlist / Wishlist items
  const wishlists = await Wishlist.find({ 'items.productId': product._id });
  for (const wishlist of wishlists) {
    const uid = String(wishlist.userId);
    if (notifiedUserIds.has(uid)) continue;

    const item = wishlist.items.find(
      (it) => String(it.productId) === String(product._id) && it.trackingEnabled !== false
    );
    if (!item) continue;

    let reason = '';
    if (item.targetPrice && currPrice <= item.targetPrice) {
      reason =
        prevPrice > 0 && prevPrice !== currPrice
          ? `${product.name} in your watchlist "${wishlist.name}" reached your target of ${formatAmount(item.targetPrice, currency)} — dropped from ${formatAmount(prevPrice, currency)} to ${formatAmount(currPrice, currency)} (Save ${formatAmount(difference, currency)}).`
          : `${product.name} in your watchlist "${wishlist.name}" reached your target price of ${formatAmount(item.targetPrice, currency)} (now ${formatAmount(currPrice, currency)}).`;
    } else if (prevPrice > 0 && currPrice < prevPrice) {
      reason = `${product.name} in your watchlist "${wishlist.name}" dropped from ${formatAmount(prevPrice, currency)} to ${formatAmount(currPrice, currency)} (Save ${formatAmount(difference, currency)}).`;
    } else if (source === 'admin' && prevPrice !== currPrice) {
      reason = `${product.name} in your watchlist "${wishlist.name}" changed from ${formatAmount(prevPrice, currency)} to ${formatAmount(currPrice, currency)} (${currPrice < prevPrice ? '-' : '+'}${formatAmount(difference, currency)}).`;
    }

    if (!reason) continue;

    const eventKey = `${eventScope}:wishlist:${wishlist._id}:${product._id}`;
    const sent = await sendPriceNotification({
      userId: wishlist.userId,
      productId: product._id,
      title: `Watchlist Update: ${product.name}`,
      message: reason,
      eventKey,
      channels: { inApp: true, email: true },
      meta: {
        productName: product.name,
        price: currPrice,
        previousPrice: prevPrice,
        difference,
        currency,
        wishlistId: wishlist._id,
        source,
      },
    });
    if (sent) {
      notifiedUserIds.add(uid);
      notificationsSent += 1;
    }
  }

  // 3. Evaluate TrackedProducts (if price dropped and user hasn't been notified yet)
  if (prevPrice > 0 && currPrice < prevPrice) {
    const tracked = await TrackedProduct.find({ productId: product._id, isActive: true });
    for (const tp of tracked) {
      const uid = String(tp.userId);
      if (notifiedUserIds.has(uid)) continue;

      const eventKey = `${eventScope}:tracked:${tp._id}`;
      const sent = await sendPriceNotification({
        userId: tp.userId,
        productId: product._id,
        title: `Price Drop: ${product.name}`,
        message: `${product.name} dropped from ${formatAmount(prevPrice, currency)} to ${formatAmount(currPrice, currency)} (Save ${formatAmount(difference, currency)}).`,
        eventKey,
        channels: { inApp: true, email: false },
        meta: {
          productName: product.name,
          price: currPrice,
          previousPrice: prevPrice,
          difference,
          currency,
          source,
        },
      });
      if (sent) {
        notifiedUserIds.add(uid);
        notificationsSent += 1;
      }
    }
  }

  return { notificationsSent };
};

module.exports = {
  evaluateAndNotifyPriceChange,
};
