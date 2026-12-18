const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    alertId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PriceAlert',
      default: null,
    },
    type: {
      type: String,
      enum: ['price_alert', 'system', 'deal', 'shared_wishlist'],
      default: 'price_alert',
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    eventKey: {
      type: String,
      default: '',
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, eventKey: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
