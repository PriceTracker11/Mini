const express = require('express');
const router = express.Router();
const AiConversation = require('../models/AiConversation');
const SupportTicket = require('../models/SupportTicket');
const { protect, optionalAuth } = require('../middleware/auth');
const { handleCustomerQuery } = require('../services/aiService');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.post('/chat', optionalAuth, async (req, res, next) => {
  try {
    const { message = '', conversationId = null, language = null } = req.body;
    const text = String(message).trim();
    if (!text) {
      return next(new AppError('Message is required', 400));
    }

    let conversation = null;
    let history = [];
    if (req.user && conversationId) {
      conversation = await AiConversation.findOne({ _id: conversationId, userId: req.user._id });
      if (conversation) {
        history = conversation.messages;
      }
    }

    const result = await handleCustomerQuery({
      message: text,
      history,
      user: req.user || null,
      requestedLang: language,
    });

    let savedMessageId = null;
    if (req.user) {
      if (!conversation) {
        conversation = await AiConversation.create({
          userId: req.user._id,
          title: text.slice(0, 50),
          messages: [],
        });
      }
      conversation.messages.push({ role: 'user', text, language: result.language });
      conversation.messages.push({
        role: 'assistant',
        text: result.reply,
        language: result.language,
        products: result.products.map((p) => p._id),
      });
      await conversation.save();
      savedMessageId = conversation.messages[conversation.messages.length - 1]._id;
    }

    return sendSuccess(res, {
      reply: result.reply,
      products: result.products,
      language: result.language,
      conversationId: conversation?._id || null,
      messageId: savedMessageId,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/conversations', protect, async (req, res, next) => {
  try {
    const conversations = await AiConversation.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean();
    return sendSuccess(res, { conversations }, 'Conversations retrieved');
  } catch (error) {
    next(error);
  }
});

router.delete('/conversations/:id', protect, async (req, res, next) => {
  try {
    await AiConversation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    return sendSuccess(res, null, 'Conversation deleted');
  } catch (error) {
    next(error);
  }
});

router.post('/feedback', protect, async (req, res, next) => {
  try {
    const { conversationId, messageId, feedback } = req.body;
    if (!['helpful', 'not_helpful'].includes(feedback)) {
      return next(new AppError('Invalid feedback value', 400));
    }
    const conv = await AiConversation.findOne({ _id: conversationId, userId: req.user._id });
    if (!conv) return next(new AppError('Conversation not found', 404));
    const msg = conv.messages.id(messageId);
    if (!msg) return next(new AppError('Message not found', 404));
    msg.feedback = feedback;
    await conv.save();
    return sendSuccess(res, null, 'Feedback recorded');
  } catch (error) {
    next(error);
  }
});

router.post('/tickets', optionalAuth, async (req, res, next) => {
  try {
    const { subject, description, category = 'other', email = '' } = req.body;
    if (!subject || !description) {
      return next(new AppError('Subject and description are required', 400));
    }
    const ticket = await SupportTicket.create({
      userId: req.user ? req.user._id : null,
      email: req.user ? req.user.email : email,
      subject: subject.trim(),
      description: description.trim(),
      category,
      createdVia: 'web',
    });
    return sendSuccess(res, { ticket }, 'Support ticket created', 201);
  } catch (error) {
    next(error);
  }
});

router.get('/tickets', protect, async (req, res, next) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { tickets }, 'Support tickets retrieved');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
