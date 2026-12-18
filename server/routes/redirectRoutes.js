const express = require('express');
const router = express.Router();
const ProductListing = require('../models/ProductListing');
const { validateRetailerUrl, buildRetailerSearchUrl } = require('../utils/urlValidator');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

const isSearchUrl = (url = '') => {
  const lower = String(url).toLowerCase();
  return (
    lower.includes('/s?k=') ||
    lower.includes('/s/?q=') ||
    lower.includes('/search?q=') ||
    lower.includes('/search?query=') ||
    lower.includes('/searchb?q=') ||
    lower.includes('/ps/?q=') ||
    lower.includes('/search/') ||
    lower.includes('/instamart/search')
  );
};

router.get('/:listingId', async (req, res, next) => {
  try {
    const listing = await ProductListing.findById(req.params.listingId).populate('storeId').lean();
    if (!listing) {
      return next(new AppError('Product listing not found', 404));
    }

    const storeSlug = listing.storeId?.slug || '';
    const searchQuery = (listing.productName || listing.modelNumber || '').trim();
    const check = validateRetailerUrl(listing.productUrl);

    // For sample catalog listings with synthetic product paths, always route to a working retailer search page
    const isSyntheticSample = listing.isSampleData && !isSearchUrl(listing.productUrl);

    if (check.valid && !isSyntheticSample) {
      if (req.query.go === '1') {
        return res.redirect(302, listing.productUrl);
      }
      return sendSuccess(
        res,
        {
          listingId: listing._id,
          storeName: listing.storeName,
          productUrl: listing.productUrl,
          redirectType: isSearchUrl(listing.productUrl) ? 'search' : 'exact',
          verifiedDomain: check.hostname,
          isSampleData: listing.isSampleData,
        },
        'Store URL validated'
      );
    }

    const searchUrl = buildRetailerSearchUrl(storeSlug, searchQuery);

    if (searchUrl) {
      if (req.query.go === '1') {
        return res.redirect(302, searchUrl);
      }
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
