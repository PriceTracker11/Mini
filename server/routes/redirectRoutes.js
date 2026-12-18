const express = require('express');
const router = express.Router();
const ProductListing = require('../models/ProductListing');
const { validateRetailerUrl, buildRetailerSearchUrl } = require('../utils/urlValidator');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.get('/:listingId', async (req, res, next) => {
  try {
    const listing = await ProductListing.findById(req.params.listingId).populate('storeId').lean();
    if (!listing) {
      return next(new AppError('Product listing not found', 404));
    }

    const check = validateRetailerUrl(listing.productUrl);
    if (check.valid) {
      return sendSuccess(
        res,
        {
          listingId: listing._id,
          storeName: listing.storeName,
          productUrl: listing.productUrl,
          redirectType: 'exact',
          verifiedDomain: check.hostname,
          isSampleData: listing.isSampleData,
        },
        'Exact product URL validated'
      );
    }

    // Option B: Fallback to exact product search results on the retailer
    const storeSlug = listing.storeId?.slug || '';
    const searchQuery = [listing.productName, listing.modelNumber].filter(Boolean).join(' ');
    const searchUrl = buildRetailerSearchUrl(storeSlug, searchQuery);

    if (searchUrl) {
      return sendSuccess(
        res,
        {
          listingId: listing._id,
          storeName: listing.storeName,
          productUrl: searchUrl,
          redirectType: 'search_fallback',
          isSampleData: listing.isSampleData,
        },
        'Redirecting to exact product search results'
      );
    }

    return next(new AppError(`Broken or invalid store link: ${check.reason}`, 422));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
