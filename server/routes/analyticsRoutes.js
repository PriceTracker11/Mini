const express = require('express');
const router = express.Router();
const Purchase = require('../models/Purchase');
const ShoppingBudget = require('../models/ShoppingBudget');
const Wishlist = require('../models/Wishlist');
const { protect } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.use(protect);

router.get('/summary', async (req, res, next) => {
  try {
    const currentMonth = req.query.month || new Date().toISOString().slice(0, 7);
    const [purchases, budget, wishlists] = await Promise.all([
      Purchase.find({ userId: req.user._id }).sort({ purchasedAt: -1 }).lean(),
      ShoppingBudget.findOne({ userId: req.user._id, month: currentMonth }).lean(),
      Wishlist.find({ userId: req.user._id }).populate('items.productId', 'currentBestPrice').lean(),
    ]);

    let totalSpent = 0;
    let totalSaved = 0;
    const byCategory = {};
    const byStore = {};
    const byMonth = {};

    for (const p of purchases) {
      totalSpent += p.amountPaid;
      if (p.mrpOrReferencePrice > p.amountPaid) {
        totalSaved += p.mrpOrReferencePrice - p.amountPaid;
      }
      byCategory[p.categoryName] = (byCategory[p.categoryName] || 0) + p.amountPaid;
      byStore[p.storeName] = (byStore[p.storeName] || 0) + p.amountPaid;
      const monthKey = new Date(p.purchasedAt).toISOString().slice(0, 7);
      byMonth[monthKey] = (byMonth[monthKey] || 0) + p.amountPaid;
    }

    const currentMonthSpent = byMonth[currentMonth] || 0;
    let wishlistValue = 0;
    for (const wl of wishlists) {
      for (const item of wl.items) {
        wishlistValue += item.productId?.currentBestPrice || 0;
      }
    }

    return sendSuccess(
      res,
      {
        currentMonth,
        totalSpent,
        currentMonthSpent,
        totalSaved,
        wishlistValue,
        budget: budget || null,
        categoryBreakdown: Object.entries(byCategory).map(([name, value]) => ({ name, value })),
        storeBreakdown: Object.entries(byStore).map(([name, value]) => ({ name, value })),
        monthlyComparison: Object.entries(byMonth)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([month, amount]) => ({ month, amount })),
        purchases,
      },
      'Spending analytics retrieved'
    );
  } catch (error) {
    next(error);
  }
});

router.post('/purchases', async (req, res, next) => {
  try {
    const { productName, categoryName, storeName, amountPaid, mrpOrReferencePrice, purchasedAt, notes } = req.body;
    if (!productName || !categoryName || !storeName || amountPaid === undefined) {
      return next(new AppError('productName, categoryName, storeName, and amountPaid are required', 400));
    }

    const purchase = await Purchase.create({
      userId: req.user._id,
      productName: productName.trim(),
      categoryName: categoryName.trim(),
      storeName: storeName.trim(),
      amountPaid: Number(amountPaid),
      mrpOrReferencePrice: Number(mrpOrReferencePrice || amountPaid),
      purchasedAt: purchasedAt ? new Date(purchasedAt) : new Date(),
      entrySource: 'manual',
      notes: notes || '',
    });

    return sendSuccess(res, { purchase }, 'Purchase logged', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/purchases/:id', async (req, res, next) => {
  try {
    await Purchase.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    return sendSuccess(res, null, 'Purchase deleted');
  } catch (error) {
    next(error);
  }
});

router.post('/budget', async (req, res, next) => {
  try {
    const { month, monthlyLimit } = req.body;
    const targetMonth = month || new Date().toISOString().slice(0, 7);
    const budget = await ShoppingBudget.findOneAndUpdate(
      { userId: req.user._id, month: targetMonth },
      { userId: req.user._id, month: targetMonth, monthlyLimit: Number(monthlyLimit) },
      { upsert: true, new: true }
    );
    return sendSuccess(res, { budget }, 'Monthly budget saved');
  } catch (error) {
    next(error);
  }
});

router.get('/export/csv', async (req, res, next) => {
  try {
    const purchases = await Purchase.find({ userId: req.user._id }).sort({ purchasedAt: -1 }).lean();
    const header = 'Date,Product,Category,Store,AmountPaid,ReferencePrice,Source,Notes\n';
    const rows = purchases
      .map((p) => {
        const date = new Date(p.purchasedAt).toISOString().slice(0, 10);
        const safe = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        return [
          date,
          safe(p.productName),
          safe(p.categoryName),
          safe(p.storeName),
          p.amountPaid,
          p.mrpOrReferencePrice,
          p.entrySource,
          safe(p.notes),
        ].join(',');
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="pricetrack-purchases.csv"');
    return res.status(200).send(header + rows);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
