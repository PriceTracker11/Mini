# PriceTrack Database Documentation (MongoDB + Mongoose)

PriceTrack uses 23 Mongoose models in `server/models/`:

1. **User** - Accounts (`USER`, `ADMIN`), bcrypt password hashes, preferences (language, currency, theme, alert channels), recentlyViewed.
2. **Category** - Product and grocery categories with `slug` and `displayOrder`.
3. **Store** - Supported retailers (`amazon-in`, `flipkart`, `croma`, `reliance-digital`, `bigbasket`, `jiomart`) with delivery thresholds and reliability scores.
4. **Product** - Canonical product records with brand, modelNumber, variant (`color`, `size`, `storage`, `ram`), price stats, and `isSampleData` flag. Text-indexed on name, brand, modelNumber, description, tags.
5. **ProductListing** - Store-specific listings linked by `(productId, storeId)` unique index, containing price, MRP, discount, seller, availability, delivery estimate, and `dataSource`.
6. **ProductSpecification** - Key-value specification map per product.
7. **PriceHistory** - Timestamped price observations indexed by `(productId, storeId, checkedAt)` and `(productId, checkedAt)`.
8. **Wishlist** - User wishlists (supports multiple named wishlists) with target price & tracking flags.
9. **TrackedProduct** - Active background price-tracking subscriptions per `(userId, productId)`.
10. **PriceAlert** - Alert rules (`target_reached`, `price_drop`, `historical_low`, `back_in_stock`, `out_of_stock`, `price_increase`) with `lastEventKey` for duplicate prevention.
11. **Notification** - In-app notifications delivered via Socket.IO and persisted with `eventKey`.
12. **UserLocation** - Saved user PIN codes and delivery localities.
13. **DeliveryEstimate** - Cached delivery estimates per `(productId, storeId, pincode)`.
14. **ExchangeRate** - Cached currency conversion rates relative to `INR`.
15. **Coupon** - Store coupons with discount type, min purchase, expiry, and `validationStatus` (`verified` / `unverified`).
16. **Review** - Customer reviews with `(userId, productId)` unique sparse index, helpful/report tracking, moderation `status`, and `source` (`pricetrack`, `external`, `sample`).
17. **ShoppingCart** - User cart items for Smart Cart Optimization.
18. **ShoppingBudget** - Monthly spending limits per `(userId, month)`.
19. **Purchase** - Manually logged or imported purchases for Spend Lens analytics.
20. **SharedWishlist** - Collaborative wishlists with unique `inviteToken`.
21. **CommunityDeal** - User-submitted deals with `normalizedUrl` duplicate detection and upvote/downvote arrays.
22. **SearchHistory** - Search query logs.
23. **ApiLog** - External provider adapter call logs (provider, status, responseTimeMs).
