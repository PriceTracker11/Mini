require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const Category = require('../models/Category');

const inferCategorySlug = (p) => {
  if (p.categorySlug) return p.categorySlug;
  const raw = `${p.category || ''} ${p.name || ''}`.toLowerCase();
  if (raw.includes('tablet') || raw.includes('ipad')) return 'tablets';
  if (raw.includes('laptop') || raw.includes('macbook')) return 'laptops';
  if (raw.includes('monitor')) return 'monitors';
  if (raw.includes('headphone') || raw.includes('wh-1000')) return 'headphones';
  if (raw.includes('earbud') || raw.includes('airpod') || raw.includes('buds')) return 'earbuds';
  if (raw.includes('watch')) return 'smartwatches';
  if (raw.includes('tv') || raw.includes('qled') || raw.includes('oled')) return 'tvs';
  if (raw.includes('phone') || raw.includes('iphone') || raw.includes('galaxy') || raw.includes('oneplus') || raw.includes('redmi')) {
    return 'smartphones';
  }
  return 'smartphones';
};

const run = async () => {
  await connectDB();

  // 1. Fix any ProductListing with price === 0 (never treat 0 as a valid price)
  const zeroListingsResult = await ProductListing.updateMany(
    { price: 0 },
    { $set: { price: null, availability: 'price_unavailable', priceStatus: 'unavailable' } }
  );

  // 2. Load category map and scan all products in MongoDB
  const categories = await Category.find().lean();
  const catIdBySlug = Object.fromEntries(categories.map((c) => [c.slug, c._id]));
  const products = await Product.find().lean();
  let zeroOrNullFixed = 0;
  let withVerifiedPrices = 0;
  let withUnavailablePrices = 0;
  let withMultipleVerifiedOffers = 0;
  let liveVerifiedProducts = 0;

  for (const p of products) {
    const listings = await ProductListing.find({ productId: p._id }).lean();
    const availablePriced = listings.filter(
      (l) =>
        l.price !== null &&
        l.price !== undefined &&
        Number(l.price) > 0 &&
        l.availability !== 'price_unavailable' &&
        l.availability !== 'out_of_stock'
    );

    const nextBest =
      availablePriced.length > 0
        ? Math.min(...availablePriced.map((l) => Number(l.price)))
        : null;

    const updates = {};
    if (p.currentBestPrice !== nextBest) {
      updates.currentBestPrice = nextBest;
      if (p.currentBestPrice === 0 || p.currentBestPrice === null || p.currentBestPrice === undefined) {
        zeroOrNullFixed += 1;
      }
    }
    const resolvedSlug = p.categorySlug || inferCategorySlug(p);
    if (!p.categorySlug) {
      updates.categorySlug = resolvedSlug;
    }
    if (!p.category || !mongoose.Types.ObjectId.isValid(String(p.category))) {
      if (catIdBySlug[resolvedSlug]) {
        updates.category = catIdBySlug[resolvedSlug];
      }
    }

    if (Object.keys(updates).length > 0) {
      await Product.updateOne({ _id: p._id }, { $set: updates });
    }

    if (nextBest !== null && nextBest > 0) {
      withVerifiedPrices += 1;
      if (availablePriced.length >= 2) {
        withMultipleVerifiedOffers += 1;
      }
      if (availablePriced.some((l) => l.priceStatus === 'verified_live')) {
        liveVerifiedProducts += 1;
      }
    } else {
      withUnavailablePrices += 1;
    }
  }

  const report = {
    totalProductsScanned: products.length,
    productsWithValidCurrentBestPrice: withVerifiedPrices,
    productsWithLiveVerifiedPrices: liveVerifiedProducts,
    productsWithUnavailablePrices: withUnavailablePrices,
    invalidZeroOrNullPricesCorrected: zeroOrNullFixed + (zeroListingsResult.modifiedCount || 0),
    productsWithMultipleVerifiedOffers: withMultipleVerifiedOffers,
  };

  console.log(JSON.stringify(report, null, 2));
  await mongoose.connection.close();
};

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run };
