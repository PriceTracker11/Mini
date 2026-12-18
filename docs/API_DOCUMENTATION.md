# PriceTrack REST API Documentation

Base URL: `http://localhost:5000/api`

All responses follow a consistent envelope:
```json
{
  "success": true,
  "message": "Description",
  "data": {}
}
```

## Authentication (`/api/auth`)
- `POST /auth/register` - Register a new user
- `POST /auth/login` - Authenticate user and return JWT
- `POST /auth/logout` - Logout
- `POST /auth/forgot-password` - Generate password reset token
- `POST /auth/reset-password` - Reset password with token
- `GET /auth/me` - Get current user profile (Protected)
- `PUT /auth/profile` - Update name, avatar, language/currency/theme preferences (Protected)
- `PUT /auth/change-password` - Change password (Protected)

## Products & Comparison (`/api/products`, `/api/compare`)
- `GET /products` - Search, filter (category, brand, store, minPrice, maxPrice, minRating, availability), sort, and paginate
- `GET /products/home/highlights` - Homepage trending, best deals, recent drops, categories
- `GET /products/categories` - List all categories
- `GET /products/suggestions?q=` - Autocomplete suggestions
- `GET /products/history` - User search history (Protected)
- `GET /products/recently-viewed` - Recently viewed products (Protected)
- `GET /products/specs/compare?ids=id1,id2` - Side-by-side specification comparison
- `GET /products/:id` - Product details, listings, specs, deal score, price prediction, best coupon
- `GET /products/:id/lookalikes` - Similar products & cheaper alternatives
- `GET /compare/:productId` - Multi-store comparison (cheapest, best effective, fastest delivery)

## Price History, Wishlist, Tracking & Alerts
- `GET /price-history/:productId?days=90` - Price history observations & stats (7d/30d/90d/180d/365d)
- `GET /wishlist` | `POST /wishlist` | `POST /wishlist/items` | `DELETE /wishlist/:wishlistId/items/:productId` (Protected)
- `GET /tracking` | `POST /tracking` | `DELETE /tracking/:productId` (Protected)
- `GET /alerts` | `POST /alerts` | `PUT /alerts/:id/toggle` | `DELETE /alerts/:id` (Protected)
- `GET /alerts/notifications/all` | `PUT /alerts/notifications/:id/read` | `PUT /alerts/notifications/read-all` (Protected)

## Customer Reviews (`/api/reviews`)
- `GET /reviews` - List approved reviews with sort & rating filters
- `GET /reviews/featured` - Featured reviews for homepage carousel
- `GET /reviews/product/:productId` - Product-specific reviews
- `GET /reviews/summary/:productId` - Rating distribution & source breakdown
- `POST /reviews` - Submit review (Protected, 1 per user per product)
- `PUT /reviews/:id` - Edit own review (Protected)
- `DELETE /reviews/:id` - Delete own review or admin delete (Protected)
- `POST /reviews/:id/helpful` - Vote helpful (Protected, duplicate prevented)
- `POST /reviews/:id/report` - Report review (Protected, duplicate prevented)

## Location, Delivery, Currency & Coupons
- `GET /locations/reverse-geocode?lat=&lon=` - Reverse geocoding for locality/PIN suggestion
- `GET /locations` | `POST /locations` | `PUT /locations/:id` | `DELETE /locations/:id` (Protected)
- `GET /delivery/compare/:productId?pincode=` - Delivery & final price comparison
- `GET /currency/rates` | `GET /currency/convert?amount=&from=&to=`
- `GET /coupons` | `POST /coupons/evaluate`

## Smart Shopping, Analytics, Deals & Admin
- `POST /ai/chat` - Database-grounded shopping assistant
- `GET /grocery/products` | `POST /grocery/optimize-basket`
- `GET /cart` | `POST /cart/items` | `DELETE /cart/items/:productId` | `GET /cart/optimize` (Protected)
- `GET /analytics/summary` | `POST /analytics/purchases` | `DELETE /analytics/purchases/:id` | `POST /analytics/budget` | `GET /analytics/export/csv` (Protected)
- `GET /shared-wishlists` | `POST /shared-wishlists` | `POST /shared-wishlists/join/:inviteToken` | `POST /shared-wishlists/:id/items` (Protected)
- `GET /deals` | `POST /deals` | `POST /deals/:id/vote` | `POST /deals/:id/report`
- `GET /admin/overview` | `POST /admin/jobs/run-price-check` | `GET /admin/users` | `PUT /admin/users/:id/toggle` | `GET /admin/reviews` | `PUT /admin/reviews/:id/status` | `DELETE /admin/reviews/:id` | `GET /admin/deals` | `PUT /admin/deals/:id/status` | `POST /admin/coupons` | `DELETE /admin/coupons/:id` (Admin only)
