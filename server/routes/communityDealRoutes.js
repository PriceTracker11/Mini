const express = require('express');
const router = express.Router();
const CommunityDeal = require('../models/CommunityDeal');
const { protect, optionalAuth } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

const normalizeUrl = (url = '') => {
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    const keepParams = new URLSearchParams();
    for (const key of ['k', 'q', 'query']) {
      if (parsed.searchParams.has(key)) {
        keepParams.set(key, parsed.searchParams.get(key));
      }
    }
    const qs = keepParams.toString();
    const base = `${parsed.protocol}//${parsed.hostname}${parsed.pathname}`.toLowerCase().replace(/\/+$/, '');
    return qs ? `${base}?${qs.toLowerCase()}` : base;
  } catch {
    return trimmed.toLowerCase().split('?')[0].replace(/\/+$/, '');
  }
};

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const deals = await CommunityDeal.find({
      status: 'approved',
      expiresAt: { $gt: new Date() },
    })
      .populate('submittedBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const formatted = deals.map((d) => ({
      ...d,
      voteScore: (d.upvotes?.length || 0) - (d.downvotes?.length || 0),
    }));

    return sendSuccess(res, { deals: formatted }, 'Community deals retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/', protect, async (req, res, next) => {
  try {
    const { title, description, productUrl, storeName, dealPrice, regularPrice, couponCode } = req.body;
    if (!title || !productUrl || !storeName || dealPrice === undefined) {
      return next(new AppError('title, productUrl, storeName, and dealPrice are required', 400));
    }

    const normUrl = normalizeUrl(productUrl);
    const duplicate = await CommunityDeal.findOne({
      normalizedUrl: normUrl,
      status: { $in: ['approved', 'pending'] },
      expiresAt: { $gt: new Date() },
    });
    if (duplicate) {
      return next(new AppError('This deal URL has already been submitted.', 409));
    }

    const deal = await CommunityDeal.create({
      submittedBy: req.user._id,
      title: title.trim(),
      description: description || '',
      productUrl: productUrl.trim(),
      normalizedUrl: normUrl,
      storeName: storeName.trim(),
      dealPrice: Number(dealPrice),
      regularPrice: Number(regularPrice || dealPrice),
      couponCode: couponCode || '',
      status: 'approved',
    });

    return sendSuccess(res, { deal }, 'Deal submitted', 201);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/vote', protect, async (req, res, next) => {
  try {
    const { direction } = req.body;
    const deal = await CommunityDeal.findById(req.params.id);
    if (!deal) {
      return next(new AppError('Deal not found', 404));
    }

    const uid = String(req.user._id);
    deal.upvotes = deal.upvotes.filter((id) => String(id) !== uid);
    deal.downvotes = deal.downvotes.filter((id) => String(id) !== uid);

    if (direction === 'up') deal.upvotes.push(req.user._id);
    else if (direction === 'down') deal.downvotes.push(req.user._id);

    await deal.save();
    return sendSuccess(
      res,
      { voteScore: deal.upvotes.length - deal.downvotes.length },
      'Vote recorded'
    );
  } catch (error) {
    next(error);
  }
});

router.post('/:id/report', protect, async (req, res, next) => {
  try {
    const deal = await CommunityDeal.findById(req.params.id);
    if (!deal) {
      return next(new AppError('Deal not found', 404));
    }
    if (!deal.reportedBy.some((id) => String(id) === String(req.user._id))) {
      deal.reportedBy.push(req.user._id);
      await deal.save();
    }
    return sendSuccess(res, { reportedCount: deal.reportedBy.length }, 'Deal reported');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
