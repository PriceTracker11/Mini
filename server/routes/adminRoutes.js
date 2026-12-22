const express = require('express');
const crypto = require('crypto');
// const nodemailer = require('nodemailer');
const router = express.Router();
const User = require('../models/User');
const AdminInvitation = require('../models/AdminInvitation');
const env = require('../config/env');
const Product = require('../models/Product');
const TrackedProduct = require('../models/TrackedProduct');
const Store = require('../models/Store');
const ApiLog = require('../models/ApiLog');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const CommunityDeal = require('../models/CommunityDeal');
const ProductListing = require('../models/ProductListing');
const PriceHistory = require('../models/PriceHistory');
const SupportTicket = require('../models/SupportTicket');
const seedDatabase = require('../utils/seed');
const { validateRetailerUrl } = require('../utils/urlValidator');
const { repairMissingImages } = require('../services/imageService');
const { evaluateAndNotifyPriceChange } = require('../services/priceAlertEvaluator');
const { protect, authorize } = require('../middleware/auth');
const { getJobStatus, runPriceCheckCycle } = require('../jobs/priceCheckJob');
const { recalculateProductRating } = require('../controllers/reviewController');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.use(protect, authorize('ADMIN'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalProducts,
      trackedProducts,
      stores,
      recentFailures,
      totalApiCalls,
      pendingReviews,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Product.countDocuments(),
      TrackedProduct.countDocuments({ isActive: true }),
      Store.find().lean(),
      ApiLog.find({ status: { $ne: 'success' } }).sort({ createdAt: -1 }).limit(15).lean(),
      ApiLog.countDocuments(),
      Review.countDocuments({ status: 'pending' }),
    ]);

    return sendSuccess(
      res,
      {
        stats: {
          totalUsers,
          activeUsers,
          totalProducts,
          trackedProducts,
          totalApiCalls,
          pendingReviews,
        },
        stores,
        recentFailures,
        scheduledJob: getJobStatus(),
        health: {
          status: 'healthy',
          uptimeSeconds: Math.round(process.uptime()),
          memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
        },
      },
      'Admin overview retrieved'
    );
  } catch (error) {
    next(error);
  }
});

router.post('/jobs/run-price-check', async (_req, res, next) => {
  try {
    const status = await runPriceCheckCycle();
    return sendSuccess(res, { scheduledJob: status }, 'Manual price check cycle completed');
  } catch (error) {
    next(error);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const users = await User.find()
      .select('name email role isActive lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { users }, 'Users retrieved');
  } catch (error) {
    next(error);
  }
});

router.put('/users/:id/toggle', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return next(new AppError('User not found', 404));
    user.isActive = !user.isActive;
    await user.save();
    return sendSuccess(res, { user }, 'User status updated');
  } catch (error) {
    next(error);
  }
});

router.get('/reviews', async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const reviews = await Review.find(filter)
      .populate('productId', 'name brand')
      .sort({ reportedCount: -1, createdAt: -1 })
      .lean();
    return sendSuccess(res, { reviews }, 'Admin reviews retrieved');
  } catch (error) {
    next(error);
  }
});

router.put('/reviews/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return next(new AppError('Invalid review status', 400));
    }
    const review = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!review) return next(new AppError('Review not found', 404));
    await recalculateProductRating(review.productId);
    return sendSuccess(res, { review }, 'Review status updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/reviews/:id', async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return next(new AppError('Review not found', 404));
    const { productId } = review;
    await review.deleteOne();
    await recalculateProductRating(productId);
    return sendSuccess(res, null, 'Review deleted by admin');
  } catch (error) {
    next(error);
  }
});

router.get('/deals', async (_req, res, next) => {
  try {
    const deals = await CommunityDeal.find()
      .populate('submittedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { deals }, 'Admin deals retrieved');
  } catch (error) {
    next(error);
  }
});

router.put('/deals/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const deal = await CommunityDeal.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!deal) return next(new AppError('Deal not found', 404));
    return sendSuccess(res, { deal }, 'Deal status updated');
  } catch (error) {
    next(error);
  }
});

router.post('/coupons', async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    return sendSuccess(res, { coupon }, 'Coupon created', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/coupons/:id', async (req, res, next) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    return sendSuccess(res, null, 'Coupon deleted');
  } catch (error) {
    next(error);
  }
});

// Admin Product & URL Management
router.post('/products', async (req, res, next) => {
  try {
    const { name, brand, modelNumber, category, categorySlug, description, currentBestPrice, isGrocery } = req.body;
    const slug = `${brand}-${name}-${Date.now()}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const product = await Product.create({
      name,
      slug,
      brand,
      modelNumber,
      category,
      categorySlug,
      description: description || '',
      currentBestPrice: Number(currentBestPrice || 0),
      lowestPrice: Number(currentBestPrice || 0),
      highestPrice: Number(currentBestPrice || 0),
      averagePrice: Number(currentBestPrice || 0),
      isGrocery: Boolean(isGrocery),
      dataSource: 'admin-manual',
      isSampleData: false,
    });
    return sendSuccess(res, { product }, 'Product created', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    await ProductListing.deleteMany({ productId: req.params.id });
    return sendSuccess(res, null, 'Product deleted');
  } catch (error) {
    next(error);
  }
});

router.put('/listings/:id/url', async (req, res, next) => {
  try {
    const { productUrl } = req.body;
    const check = validateRetailerUrl(productUrl);
    if (!check.valid) {
      return next(new AppError(check.reason, 400));
    }
    const listing = await ProductListing.findByIdAndUpdate(
      req.params.id,
      { productUrl: check.fullUrl, lastUpdated: new Date() },
      { new: true }
    );
    if (!listing) return next(new AppError('Listing not found', 404));
    return sendSuccess(res, { listing }, 'Listing URL updated');
  } catch (error) {
    next(error);
  }
});

router.post('/seed', async (_req, res, next) => {
  try {
    const result = await seedDatabase({ closeConnection: false });
    return sendSuccess(res, result, 'Database seeded safely');
  } catch (error) {
    next(error);
  }
});

router.get('/tickets', async (_req, res, next) => {
  try {
    const tickets = await SupportTicket.find().sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { tickets }, 'Support tickets retrieved');
  } catch (error) {
    next(error);
  }
});

router.put('/tickets/:id/status', async (req, res, next) => {
  try {
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!ticket) return next(new AppError('Ticket not found', 404));
    return sendSuccess(res, { ticket }, 'Ticket status updated');
  } catch (error) {
    next(error);
  }
});

// Admin Invitations (Email-based)
router.get('/invitations', async (_req, res, next) => {
  try {
    const invitations = await AdminInvitation.find()
      .populate('invitedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { invitations }, 'Admin invitations retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/invitations', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return next(new AppError('Valid recipient email is required.', 400));
    }

    
const brevoApiKey = process.env.BREVO_API_KEY;
const senderEmail =
  process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER;

if (!brevoApiKey || !senderEmail) {
  return next(
    new AppError('Brevo email service is not configured.', 503)
  );
}

const rawToken = crypto.randomBytes(32).toString('hex');
const tokenHash = crypto
  .createHash('sha256')
  .update(rawToken)
  .digest('hex');

const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
const acceptUrl =
  `${env.clientUrl}/accept-admin-invite?token=${rawToken}`;

const emailHtml = `
  <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
    <h2 style="color: #0f172a;">PriceTrack Admin Invitation</h2>
    <p style="color: #334155;">Hello,</p>
    <p style="color: #334155;">
      You have received an invitation to become an administrator
      of PriceTrack. Click below to accept your invitation.
    </p>
    <p style="margin: 24px 0;">
      <a href="${acceptUrl}"
        style="background-color: #059669; color: white; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        Accept Admin Invitation
      </a>
    </p>
    <p style="color: #64748b; font-size: 13px;">
      This invitation expires after 24 hours.
      If you were not expecting this email, you can ignore it.
    </p>
  </div>
`;

const brevoResponse = await fetch(
  'https://api.brevo.com/v3/smtp/email',
  {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': brevoApiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        name: 'PriceTrack',
        email: senderEmail,
      },
      to: [{ email }],
      subject: 'You have been invited to become a PriceTrack Admin',
      htmlContent: emailHtml,
    }),
  }
);

if (!brevoResponse.ok) {
  const errorDetails = await brevoResponse.text();

  console.error(
    'Brevo admin invitation email failed:',
    brevoResponse.status,
    errorDetails
  );

  throw new AppError(
    'Unable to send admin invitation email. Please try again later.',
    502
  );
}


    const invitation = await AdminInvitation.create({
      email,
      tokenHash,
      invitedBy: req.user._id,
      status: 'pending',
      expiresAt,
    });

    return sendSuccess(res, { invitation }, 'Admin invitation email sent', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/invitations/:id/revoke', async (req, res, next) => {
  try {
    const invitation = await AdminInvitation.findByIdAndUpdate(
      req.params.id,
      { status: 'revoked' },
      { new: true }
    );
    if (!invitation) return next(new AppError('Invitation not found', 404));
    return sendSuccess(res, { invitation }, 'Invitation revoked');
  } catch (error) {
    next(error);
  }
});

// Admin Product & Grocery Management
router.get('/products', async (req, res, next) => {
  try {
    const { q = '', page = 1, limit = 20 } = req.query;
    const filter = { isGrocery: false };
    if (q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { brand: regex }, { modelNumber: regex }];
    }
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const [products, total] = await Promise.all([
      Product.find(filter).sort({ updatedAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);
    return sendSuccess(res, { products }, 'Admin products retrieved', 200, {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
});

const recalculateProductStats = async (product) => {
  const allListings = await ProductListing.find({ productId: product._id });
  if (allListings.length > 0) {
    const prices = allListings.map((l) => Number(l.price)).filter((p) => Number.isFinite(p) && p >= 0);
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const avgPrice = Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length);
      product.currentBestPrice = minPrice;
      product.lowestPrice = product.lowestPrice > 0 ? Math.min(product.lowestPrice, minPrice) : minPrice;
      product.highestPrice = Math.max(product.highestPrice || 0, maxPrice);
      product.averagePrice = avgPrice;
    }
  }
  await product.save();
  return allListings;
};

const handleAdminProductUpdate = async (productId, body) => {
  const product = await Product.findById(productId);
  if (!product) return null;

  const previousBestPrice = Number(product.currentBestPrice || 0);
  const { name, brand, modelNumber, description, imageUrl, currentBestPrice, categorySlug, quantity, unit, listings } = body;

  if (name !== undefined) product.name = name;
  if (brand !== undefined) product.brand = brand;
  if (modelNumber !== undefined) product.modelNumber = modelNumber;
  if (description !== undefined) product.description = description;
  if (imageUrl !== undefined) product.imageUrl = imageUrl;
  if (categorySlug !== undefined) product.categorySlug = categorySlug;
  if (quantity !== undefined) product.quantity = Number(quantity);
  if (unit !== undefined) product.unit = unit;

  let priceChanged = false;

  if (Array.isArray(listings) && listings.length > 0) {
    for (const item of listings) {
      if (!item._id || item.price === undefined) continue;
      const listing = await ProductListing.findOne({ _id: item._id, productId: product._id });
      if (!listing) continue;

      const nextPrice = Number(item.price);
      if (!Number.isFinite(nextPrice) || nextPrice < 0) continue;

      const nextMrp = item.mrp !== undefined ? Number(item.mrp) : listing.mrp;
      if (listing.price !== nextPrice) {
        priceChanged = true;
        await PriceHistory.create({
          productId: product._id,
          storeId: listing.storeId,
          price: nextPrice,
          currency: listing.currency || product.currency || 'INR',
          availability: listing.availability || 'in_stock',
          checkedAt: new Date(),
          dataSource: 'admin-manual',
        });
      }

      listing.price = nextPrice;
      if (Number.isFinite(nextMrp) && nextMrp >= 0) {
        listing.mrp = nextMrp;
      }
      if (item.discount !== undefined && Number.isFinite(Number(item.discount))) {
        listing.discount = Math.max(0, Math.min(99, Math.round(Number(item.discount))));
      } else {
        listing.discount = listing.mrp > nextPrice ? Math.round(((listing.mrp - nextPrice) / listing.mrp) * 100) : 0;
      }
      if (item.availability && ['in_stock', 'limited', 'out_of_stock'].includes(item.availability)) {
        listing.availability = item.availability;
      }
      if (item.sellerName !== undefined) {
        listing.sellerName = String(item.sellerName).trim();
      }
      listing.lastUpdated = new Date();
      await listing.save();
    }
    await recalculateProductStats(product);
  } else if (currentBestPrice !== undefined) {
    const nextBest = Number(currentBestPrice);
    if (Number.isFinite(nextBest) && nextBest >= 0) {
      if (nextBest !== previousBestPrice) {
        priceChanged = true;
      }
      product.currentBestPrice = nextBest;
      if (product.lowestPrice === 0 || nextBest < product.lowestPrice) {
        product.lowestPrice = nextBest;
      }
      if (nextBest > (product.highestPrice || 0)) {
        product.highestPrice = nextBest;
      }
      await product.save();

      const firstListing = await ProductListing.findOne({ productId: product._id }).sort({ price: 1 });
      if (firstListing && priceChanged) {
        firstListing.price = nextBest;
        firstListing.discount = firstListing.mrp > nextBest ? Math.round(((firstListing.mrp - nextBest) / firstListing.mrp) * 100) : 0;
        firstListing.lastUpdated = new Date();
        await firstListing.save();

        await PriceHistory.create({
          productId: product._id,
          storeId: firstListing.storeId,
          price: nextBest,
          currency: firstListing.currency || product.currency || 'INR',
          availability: firstListing.availability || 'in_stock',
          checkedAt: new Date(),
          dataSource: 'admin-manual',
        });
      }
    }
  } else {
    await product.save();
  }

  const updatedListings = await ProductListing.find({ productId: product._id }).sort({ price: 1 }).lean();
  let notificationsSent = 0;

  if (priceChanged || Number(product.currentBestPrice) !== previousBestPrice) {
    const evalResult = await evaluateAndNotifyPriceChange({
      product,
      previousBestPrice,
      newBestPrice: product.currentBestPrice,
      source: 'admin',
    });
    notificationsSent = evalResult.notificationsSent;
  }

  return { product, listings: updatedListings, notificationsSent };
};

router.get('/products/:id/listings', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return next(new AppError('Product not found', 404));
    const listings = await ProductListing.find({ productId: product._id }).sort({ price: 1 }).lean();
    return sendSuccess(res, { product, listings }, 'Product listings retrieved');
  } catch (error) {
    next(error);
  }
});

router.put('/listings/:id/price', async (req, res, next) => {
  try {
    const { price, mrp } = req.body;
    const nextPrice = Number(price);
    if (!Number.isFinite(nextPrice) || nextPrice < 0) {
      return next(new AppError('Valid non-negative price is required', 400));
    }

    const listing = await ProductListing.findById(req.params.id);
    if (!listing) return next(new AppError('Listing not found', 404));

    const product = await Product.findById(listing.productId);
    if (!product) return next(new AppError('Parent product not found', 404));

    const previousBestPrice = Number(product.currentBestPrice || 0);
    const result = await handleAdminProductUpdate(product._id, {
      listings: [{ _id: listing._id, price: nextPrice, mrp }],
    });

    return sendSuccess(
      res,
      {
        product: result.product,
        listings: result.listings,
        notificationsSent: result.notificationsSent,
        previousBestPrice,
      },
      'Listing price updated'
    );
  } catch (error) {
    next(error);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const result = await handleAdminProductUpdate(req.params.id, req.body);
    if (!result) return next(new AppError('Product not found', 404));
    return sendSuccess(res, result, 'Product updated');
  } catch (error) {
    next(error);
  }
});

router.get('/groceries', async (req, res, next) => {
  try {
    const { q = '', page = 1, limit = 20 } = req.query;
    const filter = { isGrocery: true };
    if (q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { brand: regex }, { categorySlug: regex }];
    }
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const [groceries, total] = await Promise.all([
      Product.find(filter).sort({ updatedAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);
    return sendSuccess(res, { groceries }, 'Admin groceries retrieved', 200, {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/groceries', async (req, res, next) => {
  try {
    const { name, brand, category, categorySlug, quantity, unit, imageUrl, currentBestPrice } = req.body;
    const slug = `${brand}-${name}-${Date.now()}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const product = await Product.create({
      name,
      slug,
      brand,
      modelNumber: `GRC-${Date.now().toString().slice(-6)}`,
      category,
      categorySlug: categorySlug || 'fruits',
      quantity: Number(quantity || 1),
      unit: unit || 'kg',
      imageUrl: imageUrl || '',
      currentBestPrice: Number(currentBestPrice || 0),
      lowestPrice: Number(currentBestPrice || 0),
      highestPrice: Number(currentBestPrice || 0),
      averagePrice: Number(currentBestPrice || 0),
      isGrocery: true,
      dataSource: 'admin-manual',
      isSampleData: false,
    });
    return sendSuccess(res, { product }, 'Grocery product created', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/groceries/:id', async (req, res, next) => {
  try {
    const result = await handleAdminProductUpdate(req.params.id, req.body);
    if (!result) return next(new AppError('Grocery product not found', 404));
    return sendSuccess(res, result, 'Grocery product updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/groceries/:id', async (req, res, next) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    await ProductListing.deleteMany({ productId: req.params.id });
    return sendSuccess(res, null, 'Grocery product deleted');
  } catch (error) {
    next(error);
  }
});

router.post('/repair-product-images', async (_req, res, next) => {
  try {
    const result = await repairMissingImages({ isGrocery: false, limit: 20 });
    return sendSuccess(res, result, 'Product image repair completed');
  } catch (error) {
    next(error);
  }
});

router.post('/repair-grocery-images', async (_req, res, next) => {
  try {
    const result = await repairMissingImages({ isGrocery: true, limit: 20 });
    return sendSuccess(res, result, 'Grocery image repair completed');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
