const mongoose = require('mongoose');

const apiLogSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      required: true,
    },
    endpoint: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['success', 'failure', 'rate_limited', 'timeout'],
      required: true,
    },
    responseTimeMs: {
      type: Number,
      default: 0,
    },
    errorMessage: {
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

apiLogSchema.index({ provider: 1, createdAt: -1 });
apiLogSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('ApiLog', apiLogSchema);
