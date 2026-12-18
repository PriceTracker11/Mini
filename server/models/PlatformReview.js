const mongoose = require('mongoose');

const platformReviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    category: {
      type: String,
      enum: [
        'Overall Experience',
        'UI/UX',
        'Product Comparison',
        'Price Tracking',
        'Grocery Comparison',
        'AI Assistant',
        'Customer Support',
        'Suggestions',
      ],
      default: 'Overall Experience',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    reportedCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

platformReviewSchema.index({ status: 1, createdAt: -1 });
platformReviewSchema.index({ userId: 1 });

module.exports = mongoose.model('PlatformReview', platformReviewSchema);
