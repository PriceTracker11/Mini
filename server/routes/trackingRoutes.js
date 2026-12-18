const express = require('express');
const router = express.Router();
const TrackedProduct = require('../models/TrackedProduct');
const { protect } = require('../middleware/auth');
const { sendSuccess } = require('../utils/apiResponse');

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const tracked = await TrackedProduct.find({ userId: req.user._id })
      .populate('productId')
      .sort({ updatedAt: -1 })
      .lean();
    return sendSuccess(res, { tracked }, 'Tracked products retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { productId, targetPrice, maxBudget, isActive = true } = req.body;
    const item = await TrackedProduct.findOneAndUpdate(
      { userId: req.user._id, productId },
      {
        userId: req.user._id,
        productId,
        targetPrice: targetPrice || null,
        maxBudget: maxBudget || null,
        isActive: Boolean(isActive),
      },
      { upsert: true, new: true }
    ).populate('productId');

    return sendSuccess(res, { tracked: item }, 'Product tracking updated', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/:productId', async (req, res, next) => {
  try {
    await TrackedProduct.findOneAndDelete({
      userId: req.user._id,
      productId: req.params.productId,
    });
    return sendSuccess(res, null, 'Product tracking removed');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
