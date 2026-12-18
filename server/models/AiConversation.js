const mongoose = require('mongoose');

const aiMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'te'],
      default: 'en',
    },
    feedback: {
      type: String,
      enum: ['helpful', 'not_helpful', null],
      default: null,
    },
    products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      default: 'GL-Mitra Conversation',
    },
    messages: [aiMessageSchema],
  },
  { timestamps: true }
);

aiConversationSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('AiConversation', aiConversationSchema);
