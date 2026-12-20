const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
    },
    modelNumber: {
      type: String,
      required: true,
      trim: true,
    },
    eanOrAsin: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    categorySlug: {
      type: String,
      required: true,
      lowercase: true,
    },
    description: {
      type: String,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    variant: {
      color: { type: String, default: '' },
      size: { type: String, default: '' },
      storage: { type: String, default: '' },
      ram: { type: String, default: '' },
    },
    lowestPrice: {
      type: Number,
      default: 0,
    },
    highestPrice: {
      type: Number,
      default: 0,
    },
    averagePrice: {
      type: Number,
      default: 0,
    },
    currentBestPrice: {
      type: Number,
      default: null,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    popularityScore: {
      type: Number,
      default: 0,
    },
    isTrending: {
      type: Boolean,
      default: false,
    },
    isGrocery: {
      type: Boolean,
      default: false,
    },
    quantity: {
      type: Number,
      default: 1,
    },
    unit: {
      type: String,
      default: 'unit',
    },
    originalLanguage: {
      type: String,
      default: 'en',
    },
    translations: {
      type: Map,
      of: new mongoose.Schema(
        {
          name: String,
          description: String,
        },
        { _id: false }
      ),
      default: {},
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    tags: [{ type: String, trim: true }],
    dataSource: {
      type: String,
      default: 'sample-catalog',
    },
    isSampleData: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', brand: 'text', modelNumber: 'text', description: 'text', tags: 'text' });
productSchema.index({ brand: 1, modelNumber: 1 });
productSchema.index({ categorySlug: 1, currentBestPrice: 1 });
productSchema.index({ popularityScore: -1 });

module.exports = mongoose.model('Product', productSchema);
