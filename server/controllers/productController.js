const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const ProductSpecification = require('../models/ProductSpecification');
const PriceHistory = require('../models/PriceHistory');
const Category = require('../models/Category');
const SearchHistory = require('../models/SearchHistory');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { calculateDealScore, predictPriceTrend } = require('../services/dealScoreService');
const { validateRetailerUrl } = require('../utils/urlValidator');
const ApiLog = require('../models/ApiLog');
const {
  importAndCompareUrls,
  refreshProductLivePrices,
} = require('../services/liveUrlExtractor');

const listProducts = async (req, res, next) => {
  try {
    const {
      q,
      category,
      brand,
      store,
      minPrice,
      maxPrice,
      minRating,
      availability,
      isGrocery,
      sort = 'relevance',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};
    if (category && category !== 'all') {
      filter.categorySlug = category.toLowerCase();
    }
    if (brand) {
      filter.brand = { $regex: new RegExp(brand, 'i') };
    }
    if (isGrocery === 'true') {
      filter.isGrocery = true;
    } else if (isGrocery === 'false') {
      filter.isGrocery = false;
    }
    if (minPrice || maxPrice) {
      filter.currentBestPrice = {};
      if (minPrice) filter.currentBestPrice.$gte = Number(minPrice);
      if (maxPrice) filter.currentBestPrice.$lte = Number(maxPrice);
    }
    if (minRating) {
      filter.averageRating = { $gte: Number(minRating) };
    }

    if (q && q.trim()) {
      const term = q.trim();
      if (term.startsWith('http://') || term.startsWith('https://')) {
        const listingByUrl = await ProductListing.findOne({
          productUrl: { $regex: new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        });
        if (listingByUrl) {
          filter._id = listingByUrl.productId;
        } else {
          // Extract keywords from URL path
          const urlKeywords = term
            .replace(/https?:\/\/[^/]+/, '')
            .replace(/[^a-zA-Z0-9]+/g, ' ')
            .trim();
          if (urlKeywords) {
            filter.$or = [
              { name: { $regex: new RegExp(urlKeywords.split(' ').slice(0, 3).join('|'), 'i') } },
              { modelNumber: { $regex: new RegExp(urlKeywords.split(' ').slice(0, 2).join('|'), 'i') } },
            ];
          }
        }
      } else {
        const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [
          { name: regex },
          { brand: regex },
          { modelNumber: regex },
          { categorySlug: regex },
          { tags: regex },
        ];
      }
    }

    if (store || availability) {
      const listingFilter = {};
      if (store) listingFilter.storeName = { $regex: new RegExp(store, 'i') };
      if (availability) listingFilter.availability = availability;
      const matchingListings = await ProductListing.find(listingFilter).distinct('productId');
      filter._id = filter._id
        ? { $in: matchingListings.filter((id) => String(id) === String(filter._id)) }
        : { $in: matchingListings };
    }

    let sortObj = { popularityScore: -1, createdAt: -1 };
    if (sort === 'price_asc') sortObj = { currentBestPrice: 1 };
    else if (sort === 'price_desc') sortObj = { currentBestPrice: -1 };
    else if (sort === 'rating') sortObj = { averageRating: -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };
    else if (sort === 'discount') sortObj = { highestPrice: -1, currentBestPrice: 1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).populate('category', 'name slug').sort(sortObj).skip(skip).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);

    const productIds = products.map((p) => p._id);
    const listings = await ProductListing.find({ productId: { $in: productIds } })
      .sort({ price: 1 })
      .lean();

    const listingsByProduct = listings.reduce((acc, item) => {
      const key = String(item.productId);
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});

    const isVerifiedAvailableListing = (l) =>
      l &&
      l.price !== null &&
      l.price !== undefined &&
      Number(l.price) > 0 &&
      l.availability !== 'price_unavailable' &&
      l.availability !== 'out_of_stock';

    const sortListingsWithVerifiedFirst = (arr = []) =>
      [...arr].sort((a, b) => {
        const aOk = isVerifiedAvailableListing(a);
        const bOk = isVerifiedAvailableListing(b);
        if (aOk && !bOk) return -1;
        if (!aOk && bOk) return 1;
        if (aOk && bOk) return a.price - b.price;
        return 0;
      });

    const enriched = products.map((p) => {
      const prodListings = sortListingsWithVerifiedFirst(listingsByProduct[String(p._id)] || []);
      const verifiedListings = prodListings.filter(isVerifiedAvailableListing);
      const bestListing = verifiedListings[0] || null;
      return {
        ...p,
        currentBestPrice: bestListing ? bestListing.price : null,
        listings: prodListings,
        bestListing,
        verifiedOfferCount: verifiedListings.length,
        maxDiscount: verifiedListings.reduce((m, l) => Math.max(m, l.discount || 0), 0),
      };
    });

    if (q && q.trim()) {
      await SearchHistory.create({
        userId: req.user ? req.user._id : null,
        query: q.trim(),
        resultsCount: total,
      });
    }

    return sendSuccess(
      res,
      { products: enriched },
      'Products retrieved',
      200,
      { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
    );
  } catch (error) {
    next(error);
  }
};

const getSuggestions = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      const popular = await Product.find({ isTrending: true }).select('name brand slug categorySlug').limit(6).lean();
      return sendSuccess(res, { suggestions: popular }, 'Popular suggestions');
    }
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const suggestions = await Product.find({
      $or: [{ name: regex }, { brand: regex }, { modelNumber: regex }],
    })
      .select('name brand modelNumber slug categorySlug currentBestPrice imageUrl')
      .limit(8)
      .lean();

    return sendSuccess(res, { suggestions }, 'Search suggestions');
  } catch (error) {
    next(error);
  }
};

const getSearchHistory = async (req, res, next) => {
  try {
    const history = await SearchHistory.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();
    return sendSuccess(res, { history }, 'Search history');
  } catch (error) {
    next(error);
  }
};

const getCategories = async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 }).lean();
    return sendSuccess(res, { categories }, 'Categories retrieved');
  } catch (error) {
    next(error);
  }
};

const getHomeHighlights = async (_req, res, next) => {
  try {
    const [trending, recent, categories, allListings] = await Promise.all([
      Product.find({ isTrending: true, isGrocery: false }).limit(8).lean(),
      Product.find({ isGrocery: false }).sort({ createdAt: -1 }).limit(8).lean(),
      Category.find().sort({ displayOrder: 1 }).lean(),
      ProductListing.find().sort({ discount: -1 }).limit(40).lean(),
    ]);

    const bestDealProductIds = [...new Set(allListings.map((l) => String(l.productId)))].slice(0, 8);
    const bestDeals = await Product.find({ _id: { $in: bestDealProductIds }, isGrocery: false }).lean();

    const isVerifiedListing = (l) =>
      l &&
      l.price !== null &&
      l.price !== undefined &&
      Number(l.price) > 0 &&
      l.availability !== 'price_unavailable' &&
      l.availability !== 'out_of_stock';

    const sortListingsWithVerifiedFirst = (arr = []) =>
      [...arr].sort((a, b) => {
        const aOk = isVerifiedListing(a);
        const bOk = isVerifiedListing(b);
        if (aOk && !bOk) return -1;
        if (!aOk && bOk) return 1;
        if (aOk && bOk) return a.price - b.price;
        return 0;
      });

    const attachBestListing = async (items) => {
      const ids = items.map((i) => i._id);
      const listings = await ProductListing.find({ productId: { $in: ids } }).sort({ price: 1 }).lean();
      return items.map((item) => {
        const itemListings = sortListingsWithVerifiedFirst(
          listings.filter((l) => String(l.productId) === String(item._id))
        );
        const verifiedListings = itemListings.filter(isVerifiedListing);
        const bestListing = verifiedListings[0] || null;
        return {
          ...item,
          currentBestPrice: bestListing ? bestListing.price : null,
          listings: itemListings,
          bestListing,
          verifiedOfferCount: verifiedListings.length,
          maxDiscount: verifiedListings.reduce((m, l) => Math.max(m, l.discount || 0), 0),
        };
      });
    };

    const [trendingEnriched, recentEnriched, dealsEnriched] = await Promise.all([
      attachBestListing(trending),
      attachBestListing(recent),
      attachBestListing(bestDeals),
    ]);

    // Products with recent price drops (currentBestPrice < averagePrice)
    const priceDrops = dealsEnriched.filter(
      (p) => p.averagePrice > 0 && p.currentBestPrice < p.averagePrice
    );

    return sendSuccess(
      res,
      {
        trending: trendingEnriched,
        bestDeals: dealsEnriched,
        recentProducts: recentEnriched,
        recentPriceDrops: priceDrops.length ? priceDrops : dealsEnriched.slice(0, 4),
        categories,
      },
      'Homepage highlights retrieved'
    );
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name slug').lean();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    const [rawListings, specsDoc, priceHistory, coupons] = await Promise.all([
      ProductListing.find({ productId: product._id }).populate('storeId').sort({ price: 1 }).lean(),
      ProductSpecification.findOne({ productId: product._id }).lean(),
      PriceHistory.find({ productId: product._id }).sort({ checkedAt: 1 }).lean(),
      Coupon.find({ isActive: true, expiresAt: { $gt: new Date() } }).lean(),
    ]);

    const listings = [...rawListings].sort((a, b) => {
      const aOk = a.price !== null && a.price !== undefined && a.price > 0 && a.availability !== 'price_unavailable' && a.availability !== 'out_of_stock';
      const bOk = b.price !== null && b.price !== undefined && b.price > 0 && b.availability !== 'price_unavailable' && b.availability !== 'out_of_stock';
      if (aOk && !bOk) return -1;
      if (!aOk && bOk) return 1;
      if (aOk && bOk) return a.price - b.price;
      return 0;
    });

    // Best coupon calculation
    const bestListing = listings[0] || null;
    let bestCouponDiscount = 0;
    let bestCoupon = null;
    if (bestListing) {
      for (const coupon of coupons) {
        const matchesStore = String(coupon.storeId) === String(bestListing.storeId?._id || bestListing.storeId);
        const matchesCategory = coupon.categorySlug === 'all' || coupon.categorySlug === product.categorySlug;
        const meetsMin = bestListing.price >= (coupon.minPurchaseAmount || 0);
        if (matchesStore && matchesCategory && meetsMin) {
          let discountAmt =
            coupon.discountType === 'percentage'
              ? (bestListing.price * coupon.discountValue) / 100
              : coupon.discountValue;
          if (coupon.maxDiscountAmount) {
            discountAmt = Math.min(discountAmt, coupon.maxDiscountAmount);
          }
          if (discountAmt > bestCouponDiscount) {
            bestCouponDiscount = Math.round(discountAmt);
            bestCoupon = coupon;
          }
        }
      }
    }

    const dealScore = calculateDealScore({
      currentPrice: bestListing ? bestListing.price : product.currentBestPrice,
      listings,
      priceHistory,
      bestCouponDiscount,
    });

    const prediction = predictPriceTrend(priceHistory);

    // Record recently viewed if user is logged in
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { recentlyViewed: { productId: product._id } },
      });
      await User.findByIdAndUpdate(req.user._id, {
        $push: {
          recentlyViewed: {
            $each: [{ productId: product._id, viewedAt: new Date() }],
            $position: 0,
            $slice: 12,
          },
        },
      });
    }

    const specifications = specsDoc?.specs
      ? specsDoc.specs instanceof Map
        ? Object.fromEntries(specsDoc.specs)
        : specsDoc.specs
      : {};

    return sendSuccess(
      res,
      {
        product,
        listings,
        specifications,
        highlights: specsDoc ? specsDoc.highlights : [],
        dealScore,
        prediction,
        bestCoupon,
        bestCouponDiscount,
      },
      'Product details retrieved'
    );
  } catch (error) {
    next(error);
  }
};

const getRecentlyViewed = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('recentlyViewed.productId')
      .lean();
    const products = (user?.recentlyViewed || [])
      .map((item) => item.productId)
      .filter(Boolean);
    return sendSuccess(res, { products }, 'Recently viewed products');
  } catch (error) {
    next(error);
  }
};

const getLookalikes = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    const { maxBudget, brand } = req.query;
    const filter = {
      _id: { $ne: product._id },
      categorySlug: product.categorySlug,
    };
    if (maxBudget) {
      filter.currentBestPrice = { $lte: Number(maxBudget) };
    }
    if (brand) {
      filter.brand = { $regex: new RegExp(brand, 'i') };
    }

    const candidates = await Product.find(filter).limit(12).lean();
    const scored = candidates
      .map((cand) => {
        const priceDiffRatio =
          Math.abs(cand.currentBestPrice - product.currentBestPrice) / (product.currentBestPrice || 1);
        const sameBrandBonus = cand.brand.toLowerCase() === product.brand.toLowerCase() ? 0.15 : 0;
        const similarityScore = Math.max(
          20,
          Math.min(95, Math.round((1 - Math.min(priceDiffRatio, 0.8)) * 80 + sameBrandBonus * 100))
        );
        return {
          ...cand,
          similarityScore,
          isCheaperAlternative: cand.currentBestPrice < product.currentBestPrice,
          similarityBasis: 'category-price-brand-fallback',
        };
      })
      .sort((a, b) => b.similarityScore - a.similarityScore);

    return sendSuccess(
      res,
      {
        baseProduct: product,
        similarProducts: scored,
        note: 'Similar products are distinct models matched by category, brand, and price tier.',
      },
      'Lookalike products retrieved'
    );
  } catch (error) {
    next(error);
  }
};

const compareSpecifications = async (req, res, next) => {
  try {
    const idsParam = req.query.ids || '';
    const ids = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    if (ids.length < 2) {
      return next(new AppError('Please select at least 2 products to compare specifications.', 400));
    }

    const [products, specsDocs, listings] = await Promise.all([
      Product.find({ _id: { $in: ids } }).lean(),
      ProductSpecification.find({ productId: { $in: ids } }).lean(),
      ProductListing.find({ productId: { $in: ids } }).sort({ price: 1 }).lean(),
    ]);

    const allKeysSet = new Set();
    const specMapByProduct = {};

    for (const doc of specsDocs) {
      const obj = doc.specs instanceof Map ? Object.fromEntries(doc.specs) : doc.specs || {};
      specMapByProduct[String(doc.productId)] = obj;
      Object.keys(obj).forEach((k) => allKeysSet.add(k));
    }

    const specKeys = Array.from(allKeysSet).map((key) => {
      const values = products.map((p) => (specMapByProduct[String(p._id)] || {})[key] || 'Not specified');
      const allEqual = values.every((v) => v === values[0]);
      return {
        key,
        values,
        hasDifference: !allEqual,
      };
    });

    const enrichedProducts = products.map((p) => ({
      ...p,
      bestListing: listings.find((l) => String(l.productId) === String(p._id)) || null,
    }));

    return sendSuccess(
      res,
      {
        products: enrichedProducts,
        specComparison: specKeys,
      },
      'Specification comparison generated'
    );
  } catch (error) {
    next(error);
  }
};

const fetchProductByUrl = async (req, res, next) => {
  try {
    const { url } = req.body;
    const check = validateRetailerUrl(url);
    if (!check.valid) {
      await ApiLog.create({
        provider: 'fetch-url',
        endpoint: String(url || '').slice(0, 200),
        status: 'failure',
        errorMessage: check.reason,
      }).catch(() => {});
      return next(new AppError(check.reason, 400));
    }

    // 1. Check if listing already exists in database
    const existingListing = await ProductListing.findOne({
      $or: [
        { productUrl: check.fullUrl },
        { productUrl: check.normalizedUrl },
        ...(check.productIdentifier
          ? [{ productUrl: { $regex: new RegExp(check.productIdentifier, 'i') } }]
          : []),
      ],
    })
      .populate('productId')
      .lean();

    if (existingListing && existingListing.productId) {
      return sendSuccess(
        res,
        {
          foundInCatalog: true,
          duplicate: true,
          retailer: check.retailer,
          productIdentifier: check.productIdentifier,
          product: existingListing.productId,
          listing: existingListing,
        },
        'Product already exists in PriceTrack catalog.'
      );
    }

    // 2. Check if external provider credentials are configured
    const hasAmazonCreds = Boolean(
      process.env.AMAZON_CREATORS_ACCESS_KEY && process.env.AMAZON_CREATORS_SECRET_KEY
    );
    const hasFlipkartCreds = Boolean(
      process.env.FLIPKART_AFFILIATE_ID && process.env.FLIPKART_AFFILIATE_TOKEN
    );
    const hasScrapingProvider = Boolean(
      process.env.SCRAPINGDOG_API_KEY ||
        process.env.BRIGHTDATA_API_KEY ||
        process.env.APIFY_API_TOKEN ||
        process.env.DECODO_API_KEY ||
        process.env.EASYPARSER_API_KEY
    );

    const providerAvailable =
      (check.retailer.slug === 'amazon-in' && hasAmazonCreds) ||
      (check.retailer.slug === 'flipkart' && hasFlipkartCreds) ||
      hasScrapingProvider;

    if (!providerAvailable) {
      await ApiLog.create({
        provider: check.retailer.slug,
        endpoint: check.normalizedUrl,
        status: 'failure',
        errorMessage: 'External product provider credentials not configured.',
      }).catch(() => {});

      return sendSuccess(
        res,
        {
          foundInCatalog: false,
          providerUnavailable: true,
          retailer: check.retailer,
          productIdentifier: check.productIdentifier,
          normalizedUrl: check.normalizedUrl,
          reason: `Live retrieval from ${check.retailer.name} requires configured API/provider credentials (e.g., Amazon Creators API, Flipkart Affiliate API, or Scrapingdog/BrightData).`,
          canAddManually: true,
        },
        'URL validated, but live provider credentials are not configured.'
      );
    }

    return sendSuccess(
      res,
      {
        foundInCatalog: false,
        retailer: check.retailer,
        productIdentifier: check.productIdentifier,
        normalizedUrl: check.normalizedUrl,
        canAddManually: true,
      },
      'URL validated.'
    );
  } catch (error) {
    next(error);
  }
};

const getProductListings = async (req, res, next) => {
  try {
    const listings = await ProductListing.find({ productId: req.params.id })
      .populate('storeId')
      .sort({ price: 1 })
      .lean();
    return sendSuccess(res, { listings }, 'Product listings retrieved');
  } catch (error) {
    next(error);
  }
};

const importProductUrls = async (req, res, next) => {
  try {
    const result = await importAndCompareUrls(req.body);
    return sendSuccess(res, result, 'Product URLs imported and compared', 201);
  } catch (error) {
    next(new AppError(error.message, 400));
  }
};

const refreshLivePrices = async (req, res, next) => {
  try {
    const result = await refreshProductLivePrices(req.params.id);
    return sendSuccess(res, result, 'Live prices refreshed');
  } catch (error) {
    next(new AppError(error.message, 400));
  }
};

module.exports = {
  listProducts,
  getSuggestions,
  getSearchHistory,
  getCategories,
  getHomeHighlights,
  getProductById,
  getProductListings,
  getRecentlyViewed,
  getLookalikes,
  compareSpecifications,
  fetchProductByUrl,
  importProductUrls,
  refreshLivePrices,
};
