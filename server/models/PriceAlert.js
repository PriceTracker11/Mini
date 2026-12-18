const mongoose = require('mongoose');

const priceAlertSchema = new mongoose.Schema(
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
    condition: {
      type: String,
      enum: [
        'target_reached',
        'price_drop',
        'historical_low',
        'back_in_stock',
        'out_of_stock',
        'price_increase',
      ],
      required: true,
    },
    targetPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    channels: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      browser: { type: Boolean, default: false },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastTriggeredAt: Date,
    lastTriggeredPrice: Number,
    lastEventKey: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

priceAlertSchema.index({ userId: 1, productId: 1, condition: 1 });

module.exports = mongoose.model('PriceAlert', priceAlertSchema);
