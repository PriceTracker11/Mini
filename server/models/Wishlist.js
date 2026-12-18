const mongoose = require('mongoose');

const wishlistItemSchema = new mongoose.Schema(
  {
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
    trackingEnabled: {
      type: Boolean,
      default: true,
    },
    notes: {
      type: String,
      default: '',
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const wishlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      default: 'My Wishlist',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    items: [wishlistItemSchema],
  },
  { timestamps: true }
);

wishlistSchema.index({ userId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Wishlist', wishlistSchema);
