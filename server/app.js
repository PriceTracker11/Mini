const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const env = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const compareRoutes = require('./routes/compareRoutes');
const priceHistoryRoutes = require('./routes/priceHistoryRoutes');
const trackingRoutes = require('./routes/trackingRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const alertRoutes = require('./routes/alertRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const couponRoutes = require('./routes/couponRoutes');
const locationRoutes = require('./routes/locationRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const currencyRoutes = require('./routes/currencyRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const aiRoutes = require('./routes/aiRoutes');
const groceryRoutes = require('./routes/groceryRoutes');
const cartRoutes = require('./routes/cartRoutes');
const sharedWishlistRoutes = require('./routes/sharedWishlistRoutes');
const communityDealRoutes = require('./routes/communityDealRoutes');
const adminRoutes = require('./routes/adminRoutes');
const redirectRoutes = require('./routes/redirectRoutes');
const platformReviewRoutes = require('./routes/platformReviewRoutes');
const translateRoutes = require('./routes/translateRoutes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

if (env.nodeEnv !== 'test') {
  app.use('/api', apiLimiter);
}

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'PriceTrack API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/compare', compareRoutes);
app.use('/api/price-history', priceHistoryRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/currency', currencyRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/grocery', groceryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/shared-wishlists', sharedWishlistRoutes);
app.use('/api/deals', communityDealRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/redirect', redirectRoutes);
app.use('/api/platform-reviews', platformReviewRoutes);
app.use('/api/translate', translateRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
