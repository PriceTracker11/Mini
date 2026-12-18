const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const reviewValidation = [
  body('productId').notEmpty().withMessage('productId is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('title').trim().isLength({ min: 2, max: 150 }).withMessage('Title must be 2 to 150 characters'),
  body('comment').trim().isLength({ min: 5, max: 2000 }).withMessage('Comment must be 5 to 2000 characters'),
];

router.get('/', reviewController.listAllReviews);
router.get('/featured', reviewController.getFeaturedReviews);
router.get('/product/:productId', reviewController.getProductReviews);
router.get('/summary/:productId', reviewController.getProductReviewSummary);

router.post('/', protect, reviewValidation, validate, reviewController.createReview);
router.put('/:id', protect, reviewController.updateReview);
router.delete('/:id', protect, reviewController.deleteReview);
router.post('/:id/helpful', protect, reviewController.voteHelpful);
router.post('/:id/report', protect, reviewController.reportReview);

module.exports = router;
