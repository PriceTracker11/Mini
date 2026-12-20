require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Store = require('../models/Store');
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const ProductSpecification = require('../models/ProductSpecification');
const PriceHistory = require('../models/PriceHistory');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const CommunityDeal = require('../models/CommunityDeal');
const logger = require('./logger');
const {
  PRODUCT_CATEGORIES,
  GROCERY_CATEGORIES,
  generateRegularProducts,
  generateGroceryProducts,
} = require('./seedCatalogData');

const STORES_DATA = [
  { name: 'Amazon India', slug: 'amazon-in', domain: 'amazon.in', storeType: 'marketplace', adapterKey: 'amazon-in', defaultDeliveryCharge: 40, freeDeliveryThreshold: 499, reliabilityScore: 94 },
  { name: 'Flipkart', slug: 'flipkart', domain: 'flipkart.com', storeType: 'marketplace', adapterKey: 'flipkart', defaultDeliveryCharge: 40, freeDeliveryThreshold: 500, reliabilityScore: 91 },
  { name: 'Myntra', slug: 'myntra', domain: 'myntra.com', storeType: 'fashion', adapterKey: 'myntra', defaultDeliveryCharge: 49, freeDeliveryThreshold: 799, reliabilityScore: 89 },
  { name: 'Croma', slug: 'croma', domain: 'croma.com', storeType: 'electronics', adapterKey: 'croma', defaultDeliveryCharge: 0, freeDeliveryThreshold: 0, reliabilityScore: 90 },
  { name: 'Reliance Digital', slug: 'reliance-digital', domain: 'reliancedigital.in', storeType: 'electronics', adapterKey: 'reliance-digital', defaultDeliveryCharge: 0, freeDeliveryThreshold: 0, reliabilityScore: 88 },
  { name: 'BigBasket', slug: 'bigbasket', domain: 'bigbasket.com', storeType: 'grocery', adapterKey: 'bigbasket', defaultDeliveryCharge: 30, freeDeliveryThreshold: 600, minimumOrderValue: 200, reliabilityScore: 92 },
  { name: 'JioMart', slug: 'jiomart', domain: 'jiomart.com', storeType: 'grocery', adapterKey: 'jiomart', defaultDeliveryCharge: 25, freeDeliveryThreshold: 500, minimumOrderValue: 150, reliabilityScore: 87 },
  { name: 'Blinkit', slug: 'blinkit', domain: 'blinkit.com', storeType: 'grocery', adapterKey: 'blinkit', defaultDeliveryCharge: 25, freeDeliveryThreshold: 199, minimumOrderValue: 99, reliabilityScore: 91 },
  { name: 'Zepto', slug: 'zepto', domain: 'zeptonow.com', storeType: 'grocery', adapterKey: 'zepto', defaultDeliveryCharge: 20, freeDeliveryThreshold: 199, minimumOrderValue: 99, reliabilityScore: 90 },
  { name: 'Swiggy Instamart', slug: 'swiggy-instamart', domain: 'swiggy.com', storeType: 'grocery', adapterKey: 'swiggy-instamart', defaultDeliveryCharge: 30, freeDeliveryThreshold: 299, minimumOrderValue: 149, reliabilityScore: 89 },
  { name: 'FirstCry', slug: 'firstcry', domain: 'firstcry.com', storeType: 'marketplace', adapterKey: 'firstcry', defaultDeliveryCharge: 50, freeDeliveryThreshold: 699, reliabilityScore: 88 },
  { name: 'Licious', slug: 'licious', domain: 'licious.in', storeType: 'grocery', adapterKey: 'licious', defaultDeliveryCharge: 39, freeDeliveryThreshold: 499, reliabilityScore: 91 },
  { name: 'FreshToHome', slug: 'freshtohome', domain: 'freshtohome.com', storeType: 'grocery', adapterKey: 'freshtohome', defaultDeliveryCharge: 39, freeDeliveryThreshold: 499, reliabilityScore: 90 },
];

const seedDatabase = async ({ closeConnection = true } = {}) => {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  // 1. Upsert Demo & Admin Users
  const adminHash = await User.hashPassword('Admin@123');
  const demoHash = await User.hashPassword('Demo@123');

  await User.findOneAndUpdate(
    { email: 'admin@pricetrack.local' },
    { $setOnInsert: { name: 'PriceTrack Admin', email: 'admin@pricetrack.local', passwordHash: adminHash, role: 'ADMIN' } },
    { upsert: true, new: true }
  );
  await User.findOneAndUpdate(
    { email: 'demo@pricetrack.local' },
    { $setOnInsert: { name: 'Aarav Sharma', email: 'demo@pricetrack.local', passwordHash: demoHash, role: 'USER' } },
    { upsert: true, new: true }
  );

  // 2. Upsert Categories
  const allCategories = [...PRODUCT_CATEGORIES, ...GROCERY_CATEGORIES];
  const catMap = {};
  for (const c of allCategories) {
    const doc = await Category.findOneAndUpdate(
      { slug: c.slug },
      { $set: c },
      { upsert: true, new: true }
    );
    catMap[c.slug] = doc;
  }

  // 3. Upsert Stores
  const storeMap = {};
  for (const s of STORES_DATA) {
    const doc = await Store.findOneAndUpdate(
      { slug: s.slug },
      { $set: s },
      { upsert: true, new: true }
    );
    storeMap[s.slug] = doc;
  }

  // 4. Upsert Products, Specs, Listings (idempotent by slug)
  const catalog = [...generateRegularProducts(), ...generateGroceryProducts()];
  let upsertedCount = 0;

  for (const item of catalog) {
    const prices = item.listings.map((l) => l.price);
    const bestPrice = Math.min(...prices);
    const maxMrp = Math.max(...item.listings.map((l) => l.mrp));
    const categoryDoc = catMap[item.categorySlug];

    const product = await Product.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          name: item.name,
          slug: item.slug,
          brand: item.brand,
          modelNumber: item.modelNumber,
          category: categoryDoc._id,
          categorySlug: item.categorySlug,
          description: item.description,
          imageUrl: item.imageUrl,
          variant: item.variant,
          lowestPrice: Math.round(bestPrice * 0.94),
          highestPrice: maxMrp,
          averagePrice: Math.round(bestPrice * 1.05),
          currentBestPrice: bestPrice,
          currency: 'INR',
          popularityScore: item.popularityScore,
          isTrending: Boolean(item.isTrending),
          isGrocery: Boolean(item.isGrocery),
          quantity: item.quantity || 1,
          unit: item.unit || 'unit',
          tags: item.tags,
          dataSource: 'sample-catalog',
          isSampleData: true,
        },
      },
      { upsert: true, new: true }
    );

    await ProductSpecification.findOneAndUpdate(
      { productId: product._id },
      { $set: { productId: product._id, categorySlug: item.categorySlug, specs: item.specs, highlights: item.tags } },
      { upsert: true }
    );

    for (const l of item.listings) {
      const store = storeMap[l.storeSlug];
      if (!store) continue;
      const discount = l.mrp > l.price ? Math.round(((l.mrp - l.price) / l.mrp) * 100) : 0;
      await ProductListing.findOneAndUpdate(
        { productId: product._id, storeId: store._id },
        {
          $set: {
            productId: product._id,
            storeId: store._id,
            storeName: store.name,
            productName: product.name,
            modelNumber: product.modelNumber,
            price: l.price,
            mrp: l.mrp,
            discount,
            currency: 'INR',
            productUrl: l.productUrl,
            imageUrl: item.imageUrl,
            sellerName: l.seller,
            availability: 'in_stock',
            rating: 4.3,
            deliveryCharge: l.price >= store.freeDeliveryThreshold ? 0 : store.defaultDeliveryCharge,
            estimatedDeliveryDays: l.days,
            dataSource: `sample-${store.slug}`,
            isSampleData: true,
          },
        },
        { upsert: true }
      );
    }

    // Seed initial price history only if none exists for this product
    const existingHistory = await PriceHistory.countDocuments({ productId: product._id });
    if (existingHistory === 0) {
      const firstStore = storeMap[item.listings[0].storeSlug];
      const baseP = item.listings[0].price;
      const points = [30, 20, 10, 5, 0].map((d) => ({
        productId: product._id,
        storeId: firstStore._id,
        price: d === 0 ? baseP : Math.round(baseP * (1.02 + (d % 3) * 0.02)),
        currency: 'INR',
        availability: 'in_stock',
        checkedAt: new Date(Date.now() - d * 24 * 60 * 60 * 1000),
        dataSource: 'sample-historical-seed',
      }));
      await PriceHistory.insertMany(points);
    }

    upsertedCount += 1;
  }

  // 5. Upsert Coupons
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await Coupon.findOneAndUpdate(
    { code: 'TECH1500', storeId: storeMap['amazon-in']._id },
    {
      $set: {
        code: 'TECH1500',
        storeId: storeMap['amazon-in']._id,
        storeName: 'Amazon India',
        title: 'Flat INR 1,500 off on Smartphones & Laptops',
        description: 'Applicable on orders above INR 25,000.',
        discountType: 'fixed',
        discountValue: 1500,
        minPurchaseAmount: 25000,
        categorySlug: 'smartphones',
        eligibilityNotes: 'Sample coupon for demonstration.',
        validationStatus: 'verified',
        expiresAt: nextMonth,
      },
    },
    { upsert: true }
  );

  // 6. Seed Sample Review if none exists
  const reviewCount = await Review.countDocuments();
  if (reviewCount === 0) {
    const firstProd = await Product.findOne({ isGrocery: false }).lean();
    if (firstProd) {
      await Review.create({
        productId: firstProd._id,
        authorName: 'Rohan Kulkarni',
        rating: 5,
        title: 'Caught the lowest price using the 90-day chart',
        comment: 'Comparison across stores saved me money before ordering.',
        helpfulVotes: 12,
        isFeatured: true,
        source: 'sample',
        sourcePlatform: 'Sample Review',
      });
    }
  }

  // 7. Seed 15 Realistic Deals connected to actual product records
  const sampleProducts = await Product.find({ isGrocery: false }).limit(15).lean();
  const adminDoc = await User.findOne({ email: 'admin@pricetrack.local' }).lean();
  const expiresNextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  for (const prod of sampleProducts) {
    const listing = await ProductListing.findOne({ productId: prod._id }).sort({ price: 1 }).lean();
    if (!listing) continue;
    const normUrl = listing.productUrl.toLowerCase().trim().replace(/\/+$/, '');
    await CommunityDeal.findOneAndUpdate(
      { title: `${prod.name} - ${listing.discount || 15}% off on ${listing.storeName}` },
      {
        $set: {
          productUrl: listing.productUrl,
          normalizedUrl: normUrl,
          storeName: listing.storeName,
          dealPrice: listing.price,
          regularPrice: listing.mrp,
          currency: listing.currency || 'INR',
          expiresAt: expiresNextWeek,
        },
        $setOnInsert: {
          submittedBy: adminDoc?._id,
          title: `${prod.name} - ${listing.discount || 15}% off on ${listing.storeName}`,
          description: `Verified catalog deal for ${prod.brand} (${prod.modelNumber}).`,
          status: 'approved',
        },
      },
      { upsert: true }
    );
  }

  logger.info(`Idempotent seed complete: ${upsertedCount} products upserted across ${allCategories.length} categories.`);
  if (closeConnection) {
    await mongoose.connection.close();
  }
  return { upsertedCount, categoriesCount: allCategories.length };
};

if (require.main === module) {
  seedDatabase({ closeConnection: true })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
