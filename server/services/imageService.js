const axios = require('axios');
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const logger = require('../utils/logger');
const { getEcommerceProductImage } = require('../utils/seedCatalogData');

const validateImageUrl = async (url) => {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  try {
    const res = await axios.head(url, { timeout: 5000, maxRedirects: 3 });
    const ct = (res.headers['content-type'] || '').toLowerCase();
    return res.status >= 200 && res.status < 400 && ct.startsWith('image/');
  } catch {
    return false;
  }
};

const searchOpenFoodFactsImage = async (query) => {
  try {
    const res = await axios.get('https://world.openfoodfacts.org/cgi/search.pl', {
      params: { search_terms: query, search_simple: 1, action: 'process', json: 1, page_size: 3 },
      timeout: 6000,
    });
    const products = res.data?.products || [];
    for (const p of products) {
      const candidate = p.image_front_url || p.image_url;
      if (candidate && (await validateImageUrl(candidate))) {
        return candidate;
      }
    }
  } catch (err) {
    logger.warn('OpenFoodFacts image lookup failed', { message: err.message });
  }
  return null;
};

const searchWikimediaImage = async (query) => {
  try {
    const res = await axios.get('https://commons.wikimedia.org/w/api.php', {
      params: {
        action: 'query',
        generator: 'search',
        gsrsearch: `${query} filetype:bitmap`,
        gsrnamespace: 6,
        gsrlimit: 3,
        prop: 'imageinfo',
        iiprop: 'url|mime',
        format: 'json',
      },
      headers: { 'User-Agent': 'PriceTrack-Academic-Project/1.0' },
      timeout: 6000,
    });
    const pages = Object.values(res.data?.query?.pages || {});
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (info?.url && info?.mime?.startsWith('image/') && (await validateImageUrl(info.url))) {
        return info.url;
      }
    }
  } catch (err) {
    logger.warn('Wikimedia image lookup failed', { message: err.message });
  }
  return null;
};

const fetchAuthorizedProductImage = async (product) => {
  const catalogImg = getEcommerceProductImage(product.categorySlug, product.brand);
  if (catalogImg) return catalogImg;
  if (product.isGrocery) {
    const offImg = await searchOpenFoodFactsImage(`${product.brand} ${product.categorySlug}`);
    if (offImg) return offImg;
  }
  const wikiImg = await searchWikimediaImage(`${product.brand} ${product.categorySlug}`);
  return wikiImg;
};

const repairMissingImages = async ({ isGrocery = false, limit = 25 } = {}) => {
  const missing = await Product.find({
    isGrocery,
    $or: [{ imageUrl: '' }, { imageUrl: { $exists: false } }],
  }).limit(limit);

  let repaired = 0;
  let failed = 0;

  for (const prod of missing) {
    const url = await fetchAuthorizedProductImage(prod);
    if (url) {
      prod.imageUrl = url;
      await prod.save();
      await ProductListing.updateMany({ productId: prod._id }, { imageUrl: url });
      repaired += 1;
    } else {
      failed += 1;
    }
  }

  return {
    scanned: missing.length,
    repaired,
    failed,
  };
};

module.exports = {
  validateImageUrl,
  fetchAuthorizedProductImage,
  repairMissingImages,
};
