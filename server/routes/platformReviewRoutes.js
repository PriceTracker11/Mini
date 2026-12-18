const express = require('express');
const router = express.Router();
const PlatformReview = require('../models/PlatformReview');
const { protect, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.get('/', async (_req, res, next) => {
  try {
    const reviews = await PlatformReview.find({ status: 'approved' })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const total = reviews.length;
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of reviews) {
      sum += r.rating;
      distribution[r.rating] = (distribution[r.rating] || 0) + 1;
    }

    const averageRating = total ? Number((sum / total).toFixed(2)) : 0;
    const percentages = {};
    for (const star of [5, 4, 3, 2, 1]) {
      percentages[star] = total ? Math.round((distribution[star] / total) * 100) : 0;
    }

    return sendSuccess(
      res,
      {
        reviews,
        analytics: {
          averageRating,
          totalReviews: total,
          distribution,
          percentages,
        },
      },
      'Platform reviews retrieved'
    );
  } catch (error) {
    next(error);
  }
});

router.post('/', protect, async (req, res, next) => {
  try {
    const { rating, title, comment, category = 'Overall Experience', authorName } = req.body;
    if (!rating || !title || !comment) {
      return next(new AppError('Rating, title, and comment are required', 400));
    }

    const review = await PlatformReview.create({
      userId: req.user._id,
      authorName: (authorName || req.user.name).trim(),
      rating: Number(rating),
      category,
      title: title.trim(),
      comment: comment.trim(),
      status: 'approved',
    });

    return sendSuccess(res, { review }, 'Platform review submitted', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', protect, async (req, res, next) => {
  try {
    const review = await PlatformReview.findById(req.params.id);
    if (!review) return next(new AppError('Platform review not found', 404));
    if (String(review.userId) !== String(req.user._id)) {
      return next(new AppError('You can only edit your own review', 403));
    }

    const { rating, title, comment, category } = req.body;
    if (rating !== undefined) review.rating = Number(rating);
    if (title !== undefined) review.title = title.trim();
    if (comment !== undefined) review.comment = comment.trim();
    if (category !== undefined) review.category = category;
    await review.save();

    return sendSuccess(res, { review }, 'Platform review updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', protect, async (req, res, next) => {
  try {
    const review = await PlatformReview.findById(req.params.id);
    if (!review) return next(new AppError('Platform review not found', 404));
    if (String(review.userId) !== String(req.user._id) && req.user.role !== 'ADMIN') {
      return next(new AppError('Permission denied', 403));
    }
    await review.deleteOne();
    return sendSuccess(res, null, 'Platform review deleted');
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', protect, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const review = await PlatformReview.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!review) return next(new AppError('Platform review not found', 404));
    return sendSuccess(res, { review }, 'Platform review status updated');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
