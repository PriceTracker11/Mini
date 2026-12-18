const mongoose = require('mongoose');

const productSpecificationSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      unique: true,
    },
    categorySlug: {
      type: String,
      required: true,
    },
    specs: {
      type: Map,
      of: String,
      default: {},
    },
    highlights: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProductSpecification', productSpecificationSchema);
