const Review = require('../models/Review');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

const recalculateProductRating = async (productId) => {
  const approvedReviews = await Review.find({ productId, status: 'approved' }).select('rating');
  const count = approvedReviews.length;
  const avg = count
    ? Number((approvedReviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(2))
    : 0;
  await Product.findByIdAndUpdate(productId, {
    averageRating: avg,
    reviewCount: count,
  });
};

const getFeaturedReviews = async (_req, res, next) => {
  try {
    const reviews = await Review.find({ status: 'approved', isFeatured: true })
      .populate('productId', 'name brand slug')
      .sort({ helpfulVotes: -1, createdAt: -1 })
      .limit(12)
      .lean();

    const totalCount = await Review.countDocuments({ status: 'approved' });
    const avgAgg = await Review.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } },
    ]);

    return sendSuccess(
      res,
      {
        reviews,
        averageRating: avgAgg[0] ? Number(avgAgg[0].avgRating.toFixed(2)) : 0,
        totalReviews: totalCount,
      },
      'Featured reviews retrieved'
    );
  } catch (error) {
    next(error);
  }
};

const listAllReviews = async (req, res, next) => {
  try {
    const { sort = 'recent', rating, verified, source, page = 1, limit = 15 } = req.query;
    const filter = { status: 'approved' };
    if (rating) filter.rating = Number(rating);
    if (verified === 'true') filter.isVerifiedPurchase = true;
    if (source) filter.source = source;

    let sortObj = { createdAt: -1 };
    if (sort === 'highest') sortObj = { rating: -1, createdAt: -1 };
    else if (sort === 'lowest') sortObj = { rating: 1, createdAt: -1 };
    else if (sort === 'helpful') sortObj = { helpfulVotes: -1, createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('productId', 'name brand slug imageUrl')
        .sort(sortObj)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Review.countDocuments(filter),
    ]);

    return sendSuccess(res, { reviews }, 'Reviews retrieved', 200, {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
};

const getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { sort = 'recent', rating, verified, page = 1, limit = 10 } = req.query;

    const filter = { productId, status: 'approved' };
    if (rating) filter.rating = Number(rating);
    if (verified === 'true') filter.isVerifiedPurchase = true;

    let sortObj = { createdAt: -1 };
    if (sort === 'highest') sortObj = { rating: -1, createdAt: -1 };
    else if (sort === 'lowest') sortObj = { rating: 1, createdAt: -1 };
    else if (sort === 'helpful') sortObj = { helpfulVotes: -1, createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort(sortObj)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Review.countDocuments(filter),
    ]);

    return sendSuccess(res, { reviews }, 'Product reviews retrieved', 200, {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
};

const getProductReviewSummary = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const reviews = await Review.find({ productId, status: 'approved' }).lean();
    const total = reviews.length;
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    let positiveCount = 0;
    const bySource = { pricetrack: 0, external: 0, sample: 0 };

    for (const r of reviews) {
      sum += r.rating;
      distribution[r.rating] = (distribution[r.rating] || 0) + 1;
      if (r.rating >= 4) positiveCount += 1;
      bySource[r.source] = (bySource[r.source] || 0) + 1;
    }

    const averageRating = total ? Number((sum / total).toFixed(2)) : 0;
    const positivePercentage = total ? Math.round((positiveCount / total) * 100) : 0;

    return sendSuccess(
      res,
      {
        productId,
        totalReviews: total,
        averageRating,
        positivePercentage,
        distribution,
        sourceBreakdown: bySource,
      },
      'Review summary retrieved'
    );
  } catch (error) {
    next(error);
  }
};

const createReview = async (req, res, next) => {
  try {
    const { productId, rating, title, comment, images = [] } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    const existing = await Review.findOne({ userId: req.user._id, productId });
    if (existing) {
      return next(
        new AppError('You have already reviewed this product. Edit your existing review instead.', 409)
      );
    }

    const review = await Review.create({
      userId: req.user._id,
      authorName: req.user.name,
      productId,
      rating: Number(rating),
      title: title.trim(),
      comment: comment.trim(),
      images: Array.isArray(images) ? images.slice(0, 4) : [],
      isVerifiedPurchase: false,
      status: 'approved',
      source: 'pricetrack',
      sourcePlatform: 'PriceTrack',
    });

    await recalculateProductRating(productId);
    return sendSuccess(res, { review }, 'Review submitted successfully', 201);
  } catch (error) {
    next(error);
  }
};

const updateReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return next(new AppError('Review not found', 404));
    }
    if (!review.userId || String(review.userId) !== String(req.user._id)) {
      return next(new AppError('You can only edit your own reviews.', 403));
    }

    const { rating, title, comment } = req.body;
    if (rating !== undefined) review.rating = Number(rating);
    if (title !== undefined) review.title = title.trim();
    if (comment !== undefined) review.comment = comment.trim();
    await review.save();

    await recalculateProductRating(review.productId);
    return sendSuccess(res, { review }, 'Review updated');
  } catch (error) {
    next(error);
  }
};

const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return next(new AppError('Review not found', 404));
    }
    const isOwner = review.userId && String(review.userId) === String(req.user._id);
    if (!isOwner && req.user.role !== 'ADMIN') {
      return next(new AppError('You do not have permission to delete this review.', 403));
    }

    const { productId } = review;
    await review.deleteOne();
    await recalculateProductRating(productId);

    return sendSuccess(res, null, 'Review deleted');
  } catch (error) {
    next(error);
  }
};

const voteHelpful = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return next(new AppError('Review not found', 404));
    }

    const alreadyVoted = review.helpfulVotedBy.some((id) => String(id) === String(req.user._id));
    if (alreadyVoted) {
      return next(new AppError('You have already marked this review as helpful.', 409));
    }

    review.helpfulVotedBy.push(req.user._id);
    review.helpfulVotes += 1;
    await review.save();

    return sendSuccess(res, { helpfulVotes: review.helpfulVotes }, 'Helpful vote recorded');
  } catch (error) {
    next(error);
  }
};

const reportReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return next(new AppError('Review not found', 404));
    }

    const alreadyReported = review.reportedBy.some((id) => String(id) === String(req.user._id));
    if (alreadyReported) {
      return next(new AppError('You have already reported this review.', 409));
    }

    review.reportedBy.push(req.user._id);
    review.reportedCount += 1;
    await review.save();

    return sendSuccess(res, { reportedCount: review.reportedCount }, 'Review reported for moderation');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  recalculateProductRating,
  getFeaturedReviews,
  listAllReviews,
  getProductReviews,
  getProductReviewSummary,
  createReview,
  updateReview,
  deleteReview,
  voteHelpful,
  reportReview,
};
