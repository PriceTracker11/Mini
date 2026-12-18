const BaseStoreAdapter = require('../baseAdapter');

class MyntraAdapter extends BaseStoreAdapter {
  constructor() {
    super({ storeSlug: 'myntra', storeName: 'Myntra' });
  }

  async fetchProductListing(product, existingListing) {
    const basePrice = existingListing ? existingListing.price : product.currentBestPrice || 1000;
    const mrp = existingListing ? existingListing.mrp : Math.round(basePrice * 1.2);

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
        `https://www.myntra.com/${encodeURIComponent(product.slug || product.name)}`,
      sellerName: (existingListing && existingListing.sellerName) || 'Myntra Fashion',
      availability: (existingListing && existingListing.availability) || 'in_stock',
      rating: (existingListing && existingListing.rating) || 4.2,
      lastUpdated: new Date(),
      dataSource: 'sample-myntra',
      isSampleData: true,
    });
  }
}

module.exports = new MyntraAdapter();
