const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema(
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
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },
    storeName: {
      type: String,
      required: true,
      trim: true,
    },
    amountPaid: {
      type: Number,
      required: true,
      min: 0,
    },
    mrpOrReferencePrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    purchasedAt: {
      type: Date,
      default: Date.now,
    },
    entrySource: {
      type: String,
      enum: ['manual', 'imported'],
      default: 'manual',
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

purchaseSchema.index({ userId: 1, purchasedAt: -1 });

module.exports = mongoose.model('Purchase', purchaseSchema);
