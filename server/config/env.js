require('dotenv').config();

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pricetrack',
  jwtSecret: process.env.JWT_SECRET || 'pricetrack_dev_jwt_secret_key_2026_local_only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  priceCheckCron: process.env.PRICE_CHECK_CRON || '0 */6 * * *',
  enableCronJobs: process.env.ENABLE_CRON_JOBS !== 'false',
  exchangeRateApiUrl: process.env.EXCHANGE_RATE_API_URL || 'https://open.er-api.com/v6/latest/INR',
  geocodingApiUrl: process.env.GEOCODING_API_URL || 'https://nominatim.openstreetmap.org/reverse',
  aiProvider: process.env.AI_PROVIDER || 'fallback',
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel: process.env.AI_MODEL || '',
};
