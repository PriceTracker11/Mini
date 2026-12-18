const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const Category = require('../models/Category');
const Store = require('../models/Store');
const { sendSuccess } = require('../utils/apiResponse');

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find({ isGrocery: true }).sort({ displayOrder: 1, name: 1 }).lean();
    return sendSuccess(res, { categories }, 'Grocery categories retrieved');
  } catch (error) {
    next(error);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { q = '', category = 'all', brand = '', sort = 'relevance', page = 1, limit = 24 } = req.query;
    const filter = { isGrocery: true };

    if (category && category !== 'all') {
      filter.categorySlug = category.toLowerCase();
    }
    if (brand) {
      filter.brand = { $regex: new RegExp(brand, 'i') };
    }
    if (q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { brand: regex }, { tags: regex }, { categorySlug: regex }];
    }

    let sortObj = { popularityScore: -1, name: 1 };
    if (sort === 'price_asc') sortObj = { currentBestPrice: 1 };
    else if (sort === 'price_desc') sortObj = { currentBestPrice: -1 };
    else if (sort === 'name') sortObj = { name: 1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(60, Math.max(1, parseInt(limit, 10) || 24));

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortObj).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);

    const ids = products.map((p) => p._id);
    const listings = await ProductListing.find({ productId: { $in: ids } }).sort({ price: 1 }).lean();

    const enriched = products.map((p) => {
      const prodListings = listings.filter((l) => String(l.productId) === String(p._id));
      const qty = p.quantity || 1;
      const pricePerUnit = p.currentBestPrice && qty > 0 ? Number((p.currentBestPrice / qty).toFixed(2)) : null;
      return {
        ...p,
        pricePerUnit,
        listings: prodListings,
        bestListing: prodListings[0] || null,
      };
    });

    return sendSuccess(res, { products: enriched }, 'Grocery products retrieved', 200, {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/optimize-basket', async (req, res, next) => {
  try {
    const { items = [] } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return sendSuccess(res, { storeTotals: [], splitPlan: null }, 'Empty grocery basket');
    }

    const productIds = items.map((i) => i.productId);
    const [listings, stores] = await Promise.all([
      ProductListing.find({ productId: { $in: productIds } }).populate('storeId').lean(),
      Store.find({ storeType: { $in: ['grocery', 'marketplace'] }, isActive: true }).lean(),
    ]);

    const qtyMap = {};
    for (const item of items) {
      qtyMap[String(item.productId)] = Math.max(1, Number(item.quantity) || 1);
    }

    const storeTotals = [];
    for (const store of stores) {
      let subtotal = 0;
      let coveredCount = 0;
      const missingProducts = [];
      const storeItems = [];

      for (const pid of productIds) {
        const match = listings.find(
          (l) => String(l.productId) === String(pid) && String(l.storeId?._id || l.storeId) === String(store._id)
        );
        if (match && match.availability !== 'out_of_stock') {
          const qty = qtyMap[String(pid)];
          subtotal += match.price * qty;
          coveredCount += 1;
          storeItems.push({
            listingId: match._id,
            productId: pid,
            productName: match.productName,
            unitPrice: match.price,
            quantity: qty,
            lineTotal: match.price * qty,
            productUrl: match.productUrl,
          });
        } else {
          missingProducts.push(pid);
        }
      }

      if (coveredCount === 0) continue;

      const deliveryCharge = subtotal >= (store.freeDeliveryThreshold ?? 499) ? 0 : store.defaultDeliveryCharge ?? 30;
      const meetsMinimum = subtotal >= (store.minimumOrderValue || 0);

      storeTotals.push({
        storeId: store._id,
        storeName: store.name,
        coveredItems: coveredCount,
        totalRequestedItems: productIds.length,
        subtotal,
        deliveryCharge,
        total: subtotal + deliveryCharge,
        meetsMinimum,
        minimumOrderValue: store.minimumOrderValue || 0,
        missingProducts,
        items: storeItems,
      });
    }

    storeTotals.sort((a, b) => {
      if (a.coveredItems !== b.coveredItems) return b.coveredItems - a.coveredItems;
      return a.total - b.total;
    });

    let splitSubtotal = 0;
    const splitAssignments = [];
    const storesUsed = new Set();

    for (const pid of productIds) {
      const candidates = listings
        .filter((l) => String(l.productId) === String(pid) && l.availability !== 'out_of_stock')
        .sort((a, b) => a.price - b.price);
      if (candidates[0]) {
        const qty = qtyMap[String(pid)];
        splitSubtotal += candidates[0].price * qty;
        storesUsed.add(candidates[0].storeName);
        splitAssignments.push({
          listingId: candidates[0]._id,
          productId: pid,
          productName: candidates[0].productName,
          storeName: candidates[0].storeName,
          unitPrice: candidates[0].price,
          quantity: qty,
          lineTotal: candidates[0].price * qty,
          productUrl: candidates[0].productUrl,
        });
      }
    }

    return sendSuccess(
      res,
      {
        storeTotals,
        splitPlan: {
          assignments: splitAssignments,
          subtotal: splitSubtotal,
          storesCount: storesUsed.size,
        },
        checkoutNote:
          'Retailers do not support automatic external cart transfer; each link opens the exact product page so you can add items to the retailer cart.',
      },
      'Grocery basket optimized'
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
