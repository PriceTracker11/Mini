const express = require('express');
const router = express.Router();
const ShoppingCart = require('../models/ShoppingCart');
const ProductListing = require('../models/ProductListing');
const Store = require('../models/Store');
const { protect } = require('../middleware/auth');
const { sendSuccess } = require('../utils/apiResponse');

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    let cart = await ShoppingCart.findOne({ userId: req.user._id }).populate('items.productId').lean();
    if (!cart) {
      cart = { userId: req.user._id, items: [] };
    }
    return sendSuccess(res, { cart }, 'Shopping cart retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    let cart = await ShoppingCart.findOne({ userId: req.user._id });
    if (!cart) {
      cart = await ShoppingCart.create({ userId: req.user._id, items: [] });
    }
    const existing = cart.items.find((i) => String(i.productId) === String(productId));
    if (existing) {
      existing.quantity = Math.max(1, Number(quantity));
    } else {
      cart.items.push({ productId, quantity: Math.max(1, Number(quantity)) });
    }
    await cart.save();
    const populated = await ShoppingCart.findById(cart._id).populate('items.productId').lean();
    return sendSuccess(res, { cart: populated }, 'Cart updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/items/:productId', async (req, res, next) => {
  try {
    const cart = await ShoppingCart.findOne({ userId: req.user._id });
    if (cart) {
      cart.items = cart.items.filter((i) => String(i.productId) !== req.params.productId);
      await cart.save();
    }
    return sendSuccess(res, { cart }, 'Item removed from cart');
  } catch (error) {
    next(error);
  }
});

router.get('/optimize', async (req, res, next) => {
  try {
    const cart = await ShoppingCart.findOne({ userId: req.user._id }).populate('items.productId').lean();
    if (!cart || cart.items.length === 0) {
      return sendSuccess(res, { singleStoreOptions: [], splitStrategy: null }, 'Cart is empty');
    }

    const productIds = cart.items.map((i) => i.productId?._id).filter(Boolean);
    const qtyMap = {};
    for (const item of cart.items) {
      if (item.productId) qtyMap[String(item.productId._id)] = item.quantity;
    }

    const [listings, stores] = await Promise.all([
      ProductListing.find({ productId: { $in: productIds } }).populate('storeId').lean(),
      Store.find({ isActive: true }).lean(),
    ]);

    const singleStoreOptions = [];
    for (const store of stores) {
      let subtotal = 0;
      let covered = 0;
      let maxDeliveryDays = 0;

      for (const pid of productIds) {
        const match = listings.find(
          (l) => String(l.productId) === String(pid) && String(l.storeId?._id || l.storeId) === String(store._id)
        );
        if (match && match.availability !== 'out_of_stock') {
          subtotal += match.price * qtyMap[String(pid)];
          covered += 1;
          if (typeof match.estimatedDeliveryDays === 'number') {
            maxDeliveryDays = Math.max(maxDeliveryDays, match.estimatedDeliveryDays);
          }
        }
      }
      if (covered === 0) continue;

      const deliveryCharge = subtotal >= (store.freeDeliveryThreshold ?? 499) ? 0 : store.defaultDeliveryCharge ?? 49;
      singleStoreOptions.push({
        storeName: store.name,
        coveredItems: covered,
        totalItems: productIds.length,
        isCompleteBasket: covered === productIds.length,
        subtotal,
        deliveryCharge,
        totalCost: subtotal + deliveryCharge,
        estimatedMaxDays: maxDeliveryDays || null,
      });
    }

    singleStoreOptions.sort((a, b) => {
      if (a.isCompleteBasket !== b.isCompleteBasket) return a.isCompleteBasket ? -1 : 1;
      return a.totalCost - b.totalCost;
    });

    // Split across stores
    const splitItems = [];
    const storeSubtotals = {};
    for (const pid of productIds) {
      const best = listings
        .filter((l) => String(l.productId) === String(pid) && l.availability !== 'out_of_stock')
        .sort((a, b) => a.price - b.price)[0];
      if (best) {
        const qty = qtyMap[String(pid)];
        const lineTotal = best.price * qty;
        storeSubtotals[best.storeName] = (storeSubtotals[best.storeName] || 0) + lineTotal;
        splitItems.push({
          productName: best.productName,
          storeName: best.storeName,
          unitPrice: best.price,
          quantity: qty,
          lineTotal,
        });
      }
    }

    const splitTotal = Object.values(storeSubtotals).reduce((s, v) => s + v, 0);
    const fastestStore =
      [...singleStoreOptions]
        .filter((o) => o.isCompleteBasket && o.estimatedMaxDays !== null)
        .sort((a, b) => a.estimatedMaxDays - b.estimatedMaxDays)[0] || null;

    return sendSuccess(
      res,
      {
        singleStoreOptions,
        splitStrategy: {
          items: splitItems,
          totalProductCost: splitTotal,
          storeCount: Object.keys(storeSubtotals).length,
        },
        fastestDeliveryOption: fastestStore,
      },
      'Smart cart optimized'
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
