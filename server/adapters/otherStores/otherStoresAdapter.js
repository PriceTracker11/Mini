const BaseStoreAdapter = require('../baseAdapter');

class ConfigurableStoreAdapter extends BaseStoreAdapter {
  constructor(storeSlug, storeName, baseUrl) {
    super({ storeSlug, storeName });
    this.baseUrl = baseUrl;
  }

  async fetchProductListing(product, existingListing) {
    const basePrice = existingListing ? existingListing.price : product.currentBestPrice || 1000;
    const mrp = existingListing ? existingListing.mrp : Math.round(basePrice * 1.12);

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
        `${this.baseUrl}${encodeURIComponent(product.modelNumber || product.name)}`,
      sellerName: (existingListing && existingListing.sellerName) || this.storeName,
      availability: (existingListing && existingListing.availability) || 'in_stock',
      rating: (existingListing && existingListing.rating) || 4.1,
      lastUpdated: new Date(),
      dataSource: `sample-${this.storeSlug}`,
      isSampleData: true,
    });
  }
}

module.exports = {
  croma: new ConfigurableStoreAdapter('croma', 'Croma', 'https://www.croma.com/searchB?q='),
  relianceDigital: new ConfigurableStoreAdapter(
    'reliance-digital',
    'Reliance Digital',
    'https://www.reliancedigital.in/search?q='
  ),
  bigbasket: new ConfigurableStoreAdapter(
    'bigbasket',
    'BigBasket',
    'https://www.bigbasket.com/ps/?q='
  ),
  jiomart: new ConfigurableStoreAdapter(
    'jiomart',
    'JioMart',
    'https://www.jiomart.com/search/'
  ),
};
