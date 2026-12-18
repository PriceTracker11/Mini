const mongoose = require('mongoose');

const storeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    domain: {
      type: String,
      required: true,
      trim: true,
    },
    storeType: {
      type: String,
      enum: ['marketplace', 'fashion', 'electronics', 'grocery', 'other'],
      default: 'marketplace',
    },
    adapterKey: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    supportsDeliveryEstimate: {
      type: Boolean,
      default: true,
    },
    defaultDeliveryCharge: {
      type: Number,
      default: 0,
    },
    freeDeliveryThreshold: {
      type: Number,
      default: 499,
    },
    minimumOrderValue: {
      type: Number,
      default: 0,
    },
    reliabilityScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 85,
    },
    lastSyncAt: Date,
    lastSyncStatus: {
      type: String,
      enum: ['ok', 'error', 'idle'],
      default: 'idle',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Store', storeSchema);
