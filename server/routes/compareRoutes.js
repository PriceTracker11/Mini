const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.get('/:productId', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.productId).lean();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    const listings = await ProductListing.find({ productId: product._id })
      .populate('storeId')
      .sort({ price: 1 })
      .lean();

    const inStockListings = listings.filter((l) => l.availability !== 'out_of_stock');
    const cheapestListing = inStockListings[0] || listings[0] || null;

    const listingsWithEffective = listings.map((l) => ({
      ...l,
      effectivePrice: l.price + (l.deliveryCharge || 0),
    }));

    const bestEffectiveListing =
      [...listingsWithEffective]
        .filter((l) => l.availability !== 'out_of_stock')
        .sort((a, b) => a.effectivePrice - b.effectivePrice)[0] || null;

    const fastestDeliveryListing =
      [...listingsWithEffective]
        .filter((l) => l.availability !== 'out_of_stock' && typeof l.estimatedDeliveryDays === 'number')
        .sort((a, b) => a.estimatedDeliveryDays - b.estimatedDeliveryDays)[0] || null;

    return sendSuccess(
      res,
      {
        product,
        listings: listingsWithEffective,
        cheapestListing,
        bestEffectiveListing,
        fastestDeliveryListing,
      },
      'Price comparison retrieved'
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
