const express = require('express');
const router = express.Router();
const SharedWishlist = require('../models/SharedWishlist');
const { protect } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const lists = await SharedWishlist.find({
      $or: [{ ownerId: req.user._id }, { 'collaborators.userId': req.user._id }],
    })
      .populate('ownerId', 'name email')
      .populate('items.productId', 'name brand currentBestPrice imageUrl currency')
      .sort({ updatedAt: -1 })
      .lean();
    return sendSuccess(res, { sharedWishlists: lists }, 'Shared wishlists retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, description = '' } = req.body;
    if (!title || !title.trim()) {
      return next(new AppError('Title is required', 400));
    }
    const list = await SharedWishlist.create({
      ownerId: req.user._id,
      title: title.trim(),
      description,
      collaborators: [],
      items: [],
    });
    return sendSuccess(res, { sharedWishlist: list }, 'Shared wishlist created', 201);
  } catch (error) {
    next(error);
  }
});

router.post('/join/:inviteToken', async (req, res, next) => {
  try {
    const list = await SharedWishlist.findOne({ inviteToken: req.params.inviteToken });
    if (!list) {
      return next(new AppError('Invalid invite link', 404));
    }
    const isOwner = String(list.ownerId) === String(req.user._id);
    const alreadyJoined = list.collaborators.some((c) => String(c.userId) === String(req.user._id));
    if (!isOwner && !alreadyJoined) {
      list.collaborators.push({ userId: req.user._id, role: 'editor' });
      await list.save();
    }
    return sendSuccess(res, { sharedWishlist: list }, 'Joined shared wishlist');
  } catch (error) {
    next(error);
  }
});

router.post('/:id/items', async (req, res, next) => {
  try {
    const { productId, note = '' } = req.body;
    const list = await SharedWishlist.findOne({
      _id: req.params.id,
      $or: [{ ownerId: req.user._id }, { 'collaborators.userId': req.user._id }],
    });
    if (!list) {
      return next(new AppError('Shared wishlist not found or access denied', 404));
    }
    if (!list.items.some((i) => String(i.productId) === String(productId))) {
      list.items.push({ productId, addedBy: req.user._id, note });
      await list.save();
    }
    const populated = await SharedWishlist.findById(list._id).populate(
      'items.productId',
      'name brand currentBestPrice imageUrl currency'
    );
    return sendSuccess(res, { sharedWishlist: populated }, 'Product added to shared wishlist');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
