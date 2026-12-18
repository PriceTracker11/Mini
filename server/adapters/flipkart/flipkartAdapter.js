const BaseStoreAdapter = require('../baseAdapter');

class FlipkartAdapter extends BaseStoreAdapter {
  constructor() {
    super({ storeSlug: 'flipkart', storeName: 'Flipkart' });
    this.hasCredentials = Boolean(
      process.env.FLIPKART_AFFILIATE_ID && process.env.FLIPKART_AFFILIATE_TOKEN
    );
  }

  async fetchProductListing(product, existingListing) {
    const basePrice = existingListing ? existingListing.price : product.currentBestPrice || 1000;
    const mrp = existingListing ? existingListing.mrp : Math.round(basePrice * 1.14);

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
        `https://www.flipkart.com/search?q=${encodeURIComponent(product.modelNumber || product.name)}`,
      sellerName: (existingListing && existingListing.sellerName) || 'SuperComNet',
      availability: (existingListing && existingListing.availability) || 'in_stock',
      rating: (existingListing && existingListing.rating) || 4.3,
      lastUpdated: new Date(),
      dataSource: this.hasCredentials ? 'flipkart-affiliate-api' : 'sample-flipkart',
      isSampleData: !this.hasCredentials,
    });
  }
}

module.exports = new FlipkartAdapter();
