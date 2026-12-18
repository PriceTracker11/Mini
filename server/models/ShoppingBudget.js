const mongoose = require('mongoose');

const shoppingBudgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    month: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format'],
    },
    monthlyLimit: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    categoryLimits: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

shoppingBudgetSchema.index({ userId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('ShoppingBudget', shoppingBudgetSchema);
