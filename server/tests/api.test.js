import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

let app;
let User;
let Category;
let Store;
let Product;
let ProductListing;
let PriceHistory;
let Coupon;

let userToken;
let adminToken;
let sampleProductId;
let sampleStoreId;
let createdReviewId;

const { matchProduct } = require('../services/productMatchingService');
const { calculateDealScore } = require('../services/dealScoreService');

describe('PriceTrack Backend Integration & Unit Tests', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test_secret_key_for_vitest';
    await mongoose.connect('mongodb://127.0.0.1:27017/pricetrack_test');
    await mongoose.connection.db.dropDatabase();

    app = require('../app');
    User = require('../models/User');
    Category = require('../models/Category');
    Store = require('../models/Store');
    Product = require('../models/Product');
    ProductListing = require('../models/ProductListing');
    PriceHistory = require('../models/PriceHistory');
    Coupon = require('../models/Coupon');

    const cat = await Category.create({ name: 'Smartphones', slug: 'smartphones' });
    const store = await Store.create({
      name: 'Amazon India',
      slug: 'amazon-in',
      domain: 'amazon.in',
      adapterKey: 'amazon-in',
      defaultDeliveryCharge: 40,
      freeDeliveryThreshold: 499,
    });
    sampleStoreId = store._id;

    const product = await Product.create({
      name: 'Apple iPhone 15 (128GB, Black)',
      slug: 'apple-iphone-15-128gb',
      brand: 'Apple',
      modelNumber: 'MTP03HN/A',
      category: cat._id,
      categorySlug: 'smartphones',
      variant: { color: 'Black', storage: '128GB' },
      currentBestPrice: 61999,
      lowestPrice: 60000,
      highestPrice: 79900,
      averagePrice: 65000,
    });
    sampleProductId = product._id;

    await ProductListing.create({
      productId: product._id,
      storeId: store._id,
      storeName: 'Amazon India',
      productName: product.name,
      modelNumber: product.modelNumber,
      price: 61999,
      mrp: 79900,
      discount: 22,
      productUrl: 'https://amazon.in/dp/test',
      deliveryCharge: 0,
      estimatedDeliveryDays: 2,
      dataSource: 'test-seed',
    });

    await PriceHistory.insertMany(
      Array.from({ length: 8 }).map((_, idx) => ({
        productId: product._id,
        storeId: store._id,
        price: 64000 - idx * 250,
        currency: 'INR',
        checkedAt: new Date(Date.now() - (8 - idx) * 24 * 60 * 60 * 1000),
        dataSource: 'test-seed',
      }))
    );

    await Coupon.create({
      code: 'TEST1000',
      storeId: store._id,
      storeName: 'Amazon India',
      title: 'Flat 1000 off',
      discountType: 'fixed',
      discountValue: 1000,
      minPurchaseAmount: 10000,
      categorySlug: 'smartphones',
      validationStatus: 'verified',
      expiresAt: new Date(Date.now() + 86400000),
    });

    const adminHash = await User.hashPassword('Admin@123');
    await User.create({
      name: 'Admin User',
      email: 'admin@test.local',
      passwordHash: adminHash,
      role: 'ADMIN',
    });
  }, 30000);

  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  it('matches exact product models and rejects different variants', () => {
    const existing = [
      {
        brand: 'Apple',
        name: 'Apple iPhone 15',
        modelNumber: 'MTP03HN/A',
        variant: { color: 'Black', storage: '128GB' },
      },
    ];

    const exact = matchProduct(
      {
        brand: 'Apple',
        name: 'Apple iPhone 15',
        modelNumber: 'MTP03HN/A',
        variant: { color: 'Black', storage: '128GB' },
      },
      existing
    );
    expect(exact.matched).toBe(true);

    const diffStorage = matchProduct(
      {
        brand: 'Apple',
        name: 'Apple iPhone 15',
        modelNumber: 'MTP03HN/A',
        variant: { color: 'Black', storage: '256GB' },
      },
      existing
    );
    expect(diffStorage.matched).toBe(false);
  });

  it('registers a user, logs in, and accesses protected profile', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Test Shopper',
      email: 'shopper@test.local',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.token).toBeTruthy();
    userToken = regRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('shopper@test.local');

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.local',
      password: 'Admin@123',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.token;
  });

  it('searches products, compares prices, and fetches price history', async () => {
    const searchRes = await request(app).get('/api/products?q=iPhone');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.products.length).toBeGreaterThan(0);

    const cmpRes = await request(app).get(`/api/compare/${sampleProductId}`);
    expect(cmpRes.status).toBe(200);
    expect(cmpRes.body.data.cheapestListing.price).toBe(61999);

    const histRes = await request(app).get(`/api/price-history/${sampleProductId}?days=30`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.history.length).toBe(8);
  });

  it('calculates delivery estimates, coupons, and deal score', async () => {
    const delRes = await request(app).get(`/api/delivery/compare/${sampleProductId}?pincode=500001`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.cheapestFinal.finalPrice).toBe(60999);

    const couponRes = await request(app).post('/api/coupons/evaluate').send({
      storeId: sampleStoreId,
      price: 61999,
      categorySlug: 'smartphones',
    });
    expect(couponRes.status).toBe(200);
    expect(couponRes.body.data.bestCoupon.code).toBe('TEST1000');

    const score = calculateDealScore({
      currentPrice: 61999,
      listings: [{ mrp: 79900, deliveryCharge: 0 }],
      priceHistory: [{ price: 65000 }, { price: 66000 }, { price: 63000 }],
      bestCouponDiscount: 1000,
    });
    expect(score.score).toBeGreaterThan(50);
  });

  it('creates price alert and submits/votes/moderates reviews', async () => {
    const alertRes = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        productId: sampleProductId,
        condition: 'target_reached',
        targetPrice: 60000,
      });
    expect(alertRes.status).toBe(201);

    const revRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        productId: sampleProductId,
        rating: 5,
        title: 'Solid phone',
        comment: 'Great performance and battery life.',
      });
    expect(revRes.status).toBe(201);
    createdReviewId = revRes.body.data.review._id;

    // Duplicate review should be rejected
    const dupRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        productId: sampleProductId,
        rating: 4,
        title: 'Another review',
        comment: 'Should fail duplicate check.',
      });
    expect(dupRes.status).toBe(409);

    const voteRes = await request(app)
      .post(`/api/reviews/${createdReviewId}/helpful`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(voteRes.status).toBe(200);
    expect(voteRes.body.data.helpfulVotes).toBe(1);
  });

  it('enforces admin authorization on admin endpoints', async () => {
    const forbiddenRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbiddenRes.status).toBe(403);

    const adminRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);

    const modRes = await request(app)
      .put(`/api/admin/reviews/${createdReviewId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    expect(modRes.status).toBe(200);
  });

  it('allows admin to update product prices and notifies alert/watchlist users', async () => {
    // Also add product to user wishlist (watchlist)
    const wishRes = await request(app)
      .post('/api/wishlist/items')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ productId: sampleProductId, targetPrice: 59000 });
    expect([200, 201]).toContain(wishRes.status);

    const listingsRes = await request(app)
      .get(`/api/admin/products/${sampleProductId}/listings`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listingsRes.status).toBe(200);
    expect(listingsRes.body.data.listings.length).toBeGreaterThan(0);

    const listingId = listingsRes.body.data.listings[0]._id;
    const updateRes = await request(app)
      .put(`/api/admin/products/${sampleProductId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        listings: [{ _id: listingId, price: 58000 }],
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.product.currentBestPrice).toBe(58000);
    expect(updateRes.body.data.notificationsSent).toBeGreaterThanOrEqual(1);

    const notifRes = await request(app)
      .get('/api/alerts/notifications/all')
      .set('Authorization', `Bearer ${userToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.notifications.length).toBeGreaterThanOrEqual(1);
    expect(notifRes.body.data.notifications[0].message).toContain('58,000');
  });
});
