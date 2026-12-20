const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const Coupon = require('../models/Coupon');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

const METRO_PIN_PREFIXES = ['11', '40', '50', '56', '60', '70', '38', '41'];

router.get('/compare/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    const pincode = (req.query.pincode || '').trim();

    const product = await Product.findById(productId).lean();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    const [listings, coupons] = await Promise.all([
      ProductListing.find({ productId }).populate('storeId').lean(),
      Coupon.find({ isActive: true, expiresAt: { $gt: new Date() } }).lean(),
    ]);

    const isMetro = METRO_PIN_PREFIXES.some((prefix) => pincode.startsWith(prefix));

    const estimates = listings.map((listing) => {
      const store = listing.storeId || {};
      const supportsDelivery = store.supportsDeliveryEstimate !== false;

      const hasValidPrice =
        listing.price !== null &&
        listing.price !== undefined &&
        Number(listing.price) > 0 &&
        listing.availability !== 'price_unavailable' &&
        listing.availability !== 'out_of_stock';

      if (!supportsDelivery || !hasValidPrice) {
        return {
          listingId: listing._id,
          storeName: listing.storeName,
          productPrice: listing.price ?? null,
          deliveryCharge: null,
          eligibleDiscount: 0,
          finalPrice: null,
          estimatedDays: null,
          estimatedDateText:
            listing.availability === 'out_of_stock'
              ? 'Out of stock'
              : listing.availability === 'price_unavailable' || listing.price === null
                ? 'Price unavailable'
                : 'Delivery estimate unavailable',
          availability: listing.availability,
          priceStatus: listing.priceStatus || (hasValidPrice ? 'verified_live' : 'unavailable'),
          statusReason: listing.statusReason || '',
          lastVerifiedPrice: listing.lastVerifiedPrice ?? null,
          lastVerifiedAt: listing.lastVerifiedAt ?? null,
          variant: listing.variant || {},
          variantNote: listing.variantNote || '',
          productUrl: listing.productUrl,
        };
      }

      const freeThreshold = store.freeDeliveryThreshold ?? 499;
      const baseCharge = listing.deliveryCharge ?? store.defaultDeliveryCharge ?? 0;
      const deliveryCharge = listing.price >= freeThreshold ? 0 : baseCharge;

      // Find best eligible coupon for this store
      let eligibleDiscount = 0;
      let appliedCouponCode = null;
      for (const coupon of coupons) {
        if (String(coupon.storeId) !== String(store._id || listing.storeId)) continue;
        if (coupon.categorySlug !== 'all' && coupon.categorySlug !== product.categorySlug) continue;
        if (listing.price < (coupon.minPurchaseAmount || 0)) continue;

        let disc =
          coupon.discountType === 'percentage'
            ? (listing.price * coupon.discountValue) / 100
            : coupon.discountValue;
        if (coupon.maxDiscountAmount) {
          disc = Math.min(disc, coupon.maxDiscountAmount);
        }
        if (disc > eligibleDiscount) {
          eligibleDiscount = Math.round(disc);
          appliedCouponCode = coupon.code;
        }
      }

      const finalPrice = Math.max(0, listing.price + deliveryCharge - eligibleDiscount);
      const baseDays = typeof listing.estimatedDeliveryDays === 'number' ? listing.estimatedDeliveryDays : null;
      const adjustedDays =
        baseDays !== null && pincode ? Math.max(1, isMetro ? baseDays : baseDays + 2) : baseDays;

      let estimatedDateText = deliveryCharge === 0 ? 'Free delivery' : 'Delivery estimate unavailable';
      if (adjustedDays !== null) {
        const targetDate = new Date(Date.now() + adjustedDays * 24 * 60 * 60 * 1000);
        const dateStr = targetDate.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
        estimatedDateText =
          deliveryCharge === 0
            ? `Free delivery (${adjustedDays}d, by ${dateStr})`
            : `Est. ${adjustedDays} day${adjustedDays > 1 ? 's' : ''} (${dateStr})`;
      }

      return {
        listingId: listing._id,
        storeName: listing.storeName,
        productPrice: listing.price,
        mrp: listing.mrp ?? null,
        discountPercent: listing.discount || 0,
        deliveryCharge,
        eligibleDiscount,
        appliedCouponCode,
        finalPrice,
        estimatedDays: adjustedDays,
        estimatedDateText,
        availability: listing.availability,
        priceStatus: listing.priceStatus || 'verified_live',
        statusReason: listing.statusReason || '',
        variant: listing.variant || {},
        variantNote: listing.variantNote || '',
        lastUpdated: listing.lastUpdated,
        productUrl: listing.productUrl,
      };
    });

    const available = estimates.filter((e) => e.finalPrice !== null);
    const cheapestProduct = [...available].sort((a, b) => a.productPrice - b.productPrice)[0] || null;
    const cheapestFinal = [...available].sort((a, b) => a.finalPrice - b.finalPrice)[0] || null;
    const highestFinal = [...available].sort((a, b) => b.finalPrice - a.finalPrice)[0] || null;
    const priceDifference =
      available.length >= 2 && cheapestFinal && highestFinal
        ? highestFinal.finalPrice - cheapestFinal.finalPrice
        : null;
    const fastestDelivery =
      [...available]
        .filter((e) => e.estimatedDays !== null)
        .sort((a, b) => a.estimatedDays - b.estimatedDays)[0] || null;

    return sendSuccess(
      res,
      {
        pincode: pincode || null,
        estimates,
        cheapestProduct,
        cheapestFinal,
        priceDifference,
        verifiedOfferCount: available.length,
        fastestDelivery,
      },
      'Delivery comparison retrieved'
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
