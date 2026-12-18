const mongoose = require('mongoose');

const deliveryEstimateSchema = new mongoose.Schema(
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
    pincode: {
      type: String,
      required: true,
      trim: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    deliveryCharge: {
      type: Number,
      default: null,
    },
    estimatedDays: {
      type: Number,
      default: null,
    },
    estimatedDateText: {
      type: String,
      default: 'Delivery estimate unavailable',
    },
    dataSource: {
      type: String,
      default: 'store-rule',
    },
    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

deliveryEstimateSchema.index({ productId: 1, storeId: 1, pincode: 1 }, { unique: true });

module.exports = mongoose.model('DeliveryEstimate', deliveryEstimateSchema);
