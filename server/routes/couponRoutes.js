const express = require('express');
const router = express.Router();
const Coupon = require('../models/Coupon');
const { sendSuccess } = require('../utils/apiResponse');

router.get('/', async (req, res, next) => {
  try {
    const { store, category, status } = req.query;
    const filter = { isActive: true };
    if (store) filter.storeName = { $regex: new RegExp(store, 'i') };
    if (category && category !== 'all') filter.categorySlug = category.toLowerCase();
    if (status) filter.validationStatus = status;

    const coupons = await Coupon.find(filter).sort({ expiresAt: 1 }).lean();
    return sendSuccess(res, { coupons }, 'Coupons retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/evaluate', async (req, res, next) => {
  try {
    const { storeId, price = 0, categorySlug = 'all' } = req.body;
    const coupons = await Coupon.find({
      isActive: true,
      expiresAt: { $gt: new Date() },
      ...(storeId ? { storeId } : {}),
    }).lean();

    const evaluated = coupons.map((c) => {
      const categoryOk = c.categorySlug === 'all' || c.categorySlug === categorySlug;
      const minOk = price >= (c.minPurchaseAmount || 0);
      const isEligible = categoryOk && minOk;

      let savings = 0;
      if (isEligible) {
        savings =
          c.discountType === 'percentage' ? (price * c.discountValue) / 100 : c.discountValue;
        if (c.maxDiscountAmount) {
          savings = Math.min(savings, c.maxDiscountAmount);
        }
        savings = Math.round(savings);
      }

      return {
        ...c,
        isEligible,
        estimatedSavings: savings,
        effectivePrice: Math.max(0, price - savings),
      };
    });

    const bestCoupon =
      evaluated
        .filter((c) => c.isEligible && c.estimatedSavings > 0)
        .sort((a, b) => b.estimatedSavings - a.estimatedSavings)[0] || null;

    return sendSuccess(res, { evaluated, bestCoupon }, 'Coupons evaluated');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
