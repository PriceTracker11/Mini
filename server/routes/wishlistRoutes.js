const express = require('express');
const router = express.Router();
const Wishlist = require('../models/Wishlist');
const TrackedProduct = require('../models/TrackedProduct');
const { protect } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.use(protect);

// Get all wishlists for user
router.get('/', async (req, res, next) => {
  try {
    let wishlists = await Wishlist.find({ userId: req.user._id })
      .populate('items.productId')
      .sort({ isDefault: -1, createdAt: 1 })
      .lean();

    if (wishlists.length === 0) {
      const created = await Wishlist.create({
        userId: req.user._id,
        name: 'My Wishlist',
        isDefault: true,
        items: [],
      });
      wishlists = [created.toObject()];
    }

    return sendSuccess(res, { wishlists }, 'Wishlists retrieved');
  } catch (error) {
    next(error);
  }
});

// Create new wishlist
router.post('/', async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return next(new AppError('Wishlist name is required', 400));
    }
    const wishlist = await Wishlist.create({
      userId: req.user._id,
      name: name.trim(),
      isDefault: false,
      items: [],
    });
    return sendSuccess(res, { wishlist }, 'Wishlist created', 201);
  } catch (error) {
    next(error);
  }
});

// Add product to wishlist (defaults to default wishlist if wishlistId omitted)
router.post('/items', async (req, res, next) => {
  try {
    const { wishlistId, productId, targetPrice, maxBudget, trackingEnabled = true, notes = '' } = req.body;
    if (!productId) {
      return next(new AppError('productId is required', 400));
    }

    let wishlist = wishlistId
      ? await Wishlist.findOne({ _id: wishlistId, userId: req.user._id })
      : await Wishlist.findOne({ userId: req.user._id, isDefault: true });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        userId: req.user._id,
        name: 'My Wishlist',
        isDefault: true,
        items: [],
      });
    }

    const existingItem = wishlist.items.find((i) => String(i.productId) === String(productId));
    if (existingItem) {
      if (targetPrice !== undefined) existingItem.targetPrice = targetPrice;
      if (maxBudget !== undefined) existingItem.maxBudget = maxBudget;
      existingItem.trackingEnabled = Boolean(trackingEnabled);
      existingItem.notes = notes;
    } else {
      wishlist.items.push({
        productId,
        targetPrice: targetPrice || null,
        maxBudget: maxBudget || null,
        trackingEnabled: Boolean(trackingEnabled),
        notes,
      });
    }
    await wishlist.save();

    if (trackingEnabled) {
      await TrackedProduct.findOneAndUpdate(
        { userId: req.user._id, productId },
        {
          userId: req.user._id,
          productId,
          targetPrice: targetPrice || null,
          maxBudget: maxBudget || null,
          isActive: true,
        },
        { upsert: true, new: true }
      );
    }

    const populated = await Wishlist.findById(wishlist._id).populate('items.productId').lean();
    return sendSuccess(res, { wishlist: populated }, 'Product saved to wishlist', 201);
  } catch (error) {
    next(error);
  }
});

// Remove product from wishlist
router.delete('/:wishlistId/items/:productId', async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ _id: req.params.wishlistId, userId: req.user._id });
    if (!wishlist) {
      return next(new AppError('Wishlist not found', 404));
    }
    wishlist.items = wishlist.items.filter((i) => String(i.productId) !== req.params.productId);
    await wishlist.save();
    return sendSuccess(res, { wishlist }, 'Item removed from wishlist');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
