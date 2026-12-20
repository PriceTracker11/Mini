const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, productController.listProducts);
router.get('/home/highlights', productController.getHomeHighlights);
router.get('/categories', productController.getCategories);
router.get('/suggestions', productController.getSuggestions);
router.get('/history', protect, productController.getSearchHistory);
router.get('/recently-viewed', protect, productController.getRecentlyViewed);
router.get('/specs/compare', productController.compareSpecifications);
router.post('/fetch-url', optionalAuth, productController.fetchProductByUrl);
router.post('/import-urls', protect, productController.importProductUrls);
router.post('/:id/refresh-live', optionalAuth, productController.refreshLivePrices);
router.get('/:id/lookalikes', productController.getLookalikes);
router.get('/:id/listings', productController.getProductListings);
router.get('/:id', optionalAuth, productController.getProductById);

module.exports = router;
