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

      if (!supportsDelivery || listing.availability === 'out_of_stock') {
        return {
          listingId: listing._id,
          storeName: listing.storeName,
          productPrice: listing.price,
          deliveryCharge: null,
          eligibleDiscount: 0,
          finalPrice: null,
          estimatedDays: null,
          estimatedDateText:
            listing.availability === 'out_of_stock'
              ? 'Out of stock'
              : 'Delivery estimate unavailable',
          availability: listing.availability,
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

      let estimatedDateText = 'Delivery estimate unavailable';
      if (adjustedDays !== null) {
        const targetDate = new Date(Date.now() + adjustedDays * 24 * 60 * 60 * 1000);
        estimatedDateText = `Est. ${adjustedDays} day${adjustedDays > 1 ? 's' : ''} (${targetDate.toLocaleDateString(
          'en-IN',
          { month: 'short', day: 'numeric' }
        )})`;
      }

      return {
        listingId: listing._id,
        storeName: listing.storeName,
        productPrice: listing.price,
        deliveryCharge,
        eligibleDiscount,
        appliedCouponCode,
        finalPrice,
        estimatedDays: adjustedDays,
        estimatedDateText,
        availability: listing.availability,
        productUrl: listing.productUrl,
      };
    });

    const available = estimates.filter((e) => e.finalPrice !== null);
    const cheapestProduct = [...available].sort((a, b) => a.productPrice - b.productPrice)[0] || null;
    const cheapestFinal = [...available].sort((a, b) => a.finalPrice - b.finalPrice)[0] || null;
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
        fastestDelivery,
      },
      'Delivery comparison retrieved'
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
