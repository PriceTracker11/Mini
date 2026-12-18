const express = require('express');
const axios = require('axios');
const router = express.Router();
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

// In-memory LRU-style cache for translated dynamic strings
const translationCache = new Map();

router.post('/', async (req, res, next) => {
  try {
    const { text = '', targetLanguage = 'en', sourceLanguage = 'en' } = req.body;
    const cleanText = String(text).trim();
    if (!cleanText) {
      return next(new AppError('Text is required for translation', 400));
    }

    if (targetLanguage === sourceLanguage || targetLanguage === 'en') {
      return sendSuccess(res, {
        originalText: cleanText,
        translatedText: cleanText,
        targetLanguage,
        cached: false,
      });
    }

    const cacheKey = `${sourceLanguage}:${targetLanguage}:${cleanText}`;
    if (translationCache.has(cacheKey)) {
      return sendSuccess(res, {
        originalText: cleanText,
        translatedText: translationCache.get(cacheKey),
        targetLanguage,
        cached: true,
      });
    }

    if (env.aiApiKey && env.aiProvider === 'openai') {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: env.aiModel || 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `Translate the following text from ${sourceLanguage} to ${targetLanguage}. Preserve brand names and model numbers. Return only the translated text.`,
            },
            { role: 'user', content: cleanText },
          ],
          temperature: 0.1,
        },
        { headers: { Authorization: `Bearer ${env.aiApiKey}` }, timeout: 8000 }
      );
      const translated = response.data?.choices?.[0]?.message?.content?.trim() || cleanText;
      translationCache.set(cacheKey, translated);
      return sendSuccess(res, {
        originalText: cleanText,
        translatedText: translated,
        targetLanguage,
        cached: false,
        provider: 'openai',
      });
    }

    // Honest fallback when no external translation provider is configured
    return sendSuccess(res, {
      originalText: cleanText,
      translatedText: cleanText,
      targetLanguage,
      providerUnavailable: true,
      note: 'Configure AI_PROVIDER and AI_API_KEY in server/.env to enable dynamic translation of database records.',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
