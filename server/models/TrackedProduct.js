const mongoose = require('mongoose');

const trackedProductSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    targetPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    maxBudget: {
      type: Number,
      min: 0,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastCheckedPrice: {
      type: Number,
      default: null,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    checkIntervalHours: {
      type: Number,
      default: 6,
    },
  },
  { timestamps: true }
);

trackedProductSchema.index({ userId: 1, productId: 1 }, { unique: true });
trackedProductSchema.index({ isActive: 1 });

module.exports = mongoose.model('TrackedProduct', trackedProductSchema);
