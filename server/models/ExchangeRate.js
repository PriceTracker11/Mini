const mongoose = require('mongoose');

const exchangeRateSchema = new mongoose.Schema(
  {
    baseCurrency: {
      type: String,
      required: true,
      default: 'INR',
      uppercase: true,
    },
    rates: {
      type: Map,
      of: Number,
      required: true,
    },
    provider: {
      type: String,
      default: 'open-er-api',
    },
    fetchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

exchangeRateSchema.index({ baseCurrency: 1 }, { unique: true });

module.exports = mongoose.model('ExchangeRate', exchangeRateSchema);
