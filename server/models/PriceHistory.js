const mongoose = require('mongoose');

const priceHistorySchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    availability: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock', 'unknown'],
      default: 'in_stock',
    },
    checkedAt: {
      type: Date,
      default: Date.now,
    },
    dataSource: {
      type: String,
      default: 'sample-adapter',
    },
  },
  { timestamps: true }
);

priceHistorySchema.index({ productId: 1, storeId: 1, checkedAt: -1 });
priceHistorySchema.index({ productId: 1, checkedAt: -1 });

module.exports = mongoose.model('PriceHistory', priceHistorySchema);
