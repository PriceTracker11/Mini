const mongoose = require('mongoose');

const productListingSchema = new mongoose.Schema(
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
    storeName: {
      type: String,
      required: true,
    },
    productName: {
      type: String,
      required: true,
    },
    modelNumber: {
      type: String,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    mrp: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    productUrl: {
      type: String,
      required: true,
    },
    sellerName: {
      type: String,
      default: 'Authorized Seller',
    },
    availability: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock', 'unknown'],
      default: 'in_stock',
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: null,
    },
    deliveryCharge: {
      type: Number,
      default: 0,
    },
    estimatedDeliveryDays: {
      type: Number,
      default: null,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
    dataSource: {
      type: String,
      required: true,
      default: 'sample-adapter',
    },
    isSampleData: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

productListingSchema.index({ productId: 1, storeId: 1 }, { unique: true });
productListingSchema.index({ productId: 1, price: 1 });

module.exports = mongoose.model('ProductListing', productListingSchema);
