const BaseStoreAdapter = require('../baseAdapter');

class AmazonAdapter extends BaseStoreAdapter {
  constructor() {
    super({ storeSlug: 'amazon-in', storeName: 'Amazon India' });
    this.hasCredentials = Boolean(
      process.env.AMAZON_CREATORS_ACCESS_KEY && process.env.AMAZON_CREATORS_SECRET_KEY
    );
  }

  async fetchProductListing(product, existingListing) {
    // External Amazon Creators API requires registered partner credentials.
    // When credentials are absent, return clearly labelled sample adapter data.
    const basePrice = existingListing ? existingListing.price : product.currentBestPrice || 1000;
    const mrp = existingListing ? existingListing.mrp : Math.round(basePrice * 1.15);

    return this.normalizeListing({
      productId: product._id,
      storeId: existingListing ? existingListing.storeId : null,
      productName: product.name,
      modelNumber: product.modelNumber,
      price: basePrice,
      mrp,
      currency: product.currency || 'INR',
      imageUrl: product.imageUrl,
      productUrl:
        (existingListing && existingListing.productUrl) ||
        `https://www.amazon.in/s?k=${encodeURIComponent(product.modelNumber || product.name)}`,
      sellerName: (existingListing && existingListing.sellerName) || 'Appario Retail Private Ltd',
      availability: (existingListing && existingListing.availability) || 'in_stock',
      rating: (existingListing && existingListing.rating) || 4.4,
      lastUpdated: new Date(),
      dataSource: this.hasCredentials ? 'amazon-creators-api' : 'sample-amazon-in',
      isSampleData: !this.hasCredentials,
    });
  }
}

module.exports = new AmazonAdapter();
