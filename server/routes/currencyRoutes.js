const express = require('express');
const router = express.Router();
const currencyController = require('../controllers/currencyController');
const { protect, authorize } = require('../middleware/auth');

router.get('/rates', currencyController.getRates);
router.get('/convert', currencyController.convert);
router.post('/refresh', protect, authorize('ADMIN'), currencyController.refresh);

module.exports = router;
