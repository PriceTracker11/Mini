require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const { selectProductImageByName } = require('./productImagePools');

const inferCategorySlug = (product) => {
  if (product.categorySlug) return product.categorySlug;
  const raw = `${product.category || ''} ${product.name || ''}`.toLowerCase();
  if (raw.includes('tablet')) return 'tablets';
  if (raw.includes('laptop')) return 'laptops';
  if (raw.includes('phone') || raw.includes('iphone') || raw.includes('galaxy')) return 'smartphones';
  if (raw.includes('headphone')) return 'headphones';
  if (raw.includes('earbud') || raw.includes('airpod')) return 'earbuds';
  if (raw.includes('watch')) return 'smartwatches';
  if (raw.includes('monitor')) return 'monitors';
  if (raw.includes('tv')) return 'tvs';
  if (raw.includes('milk')) return 'milk-and-milk-products';
  return 'smartphones';
};

const run = async ({ sync = false } = {}) => {
  await connectDB();
  const products = await Product.find().sort({ categorySlug: 1, brand: 1, name: 1 }).lean();

  let corrected = 0;
  const usedByCategory = {};

  if (sync) {
    for (const p of products) {
      // Preserve official retailer images on live-imported products
      if (p.isSampleData === false && p.imageUrl) {
        continue;
      }
      const catSlug = inferCategorySlug(p);
      if (!usedByCategory[catSlug]) usedByCategory[catSlug] = new Set();

      const nextImg = selectProductImageByName(p.name, catSlug, p.brand, usedByCategory[catSlug]);
      if (p.imageUrl !== nextImg) {
        await Product.updateOne({ _id: p._id }, { $set: { imageUrl: nextImg } });
        await ProductListing.updateMany({ productId: p._id }, { $set: { imageUrl: nextImg } });
        p.imageUrl = nextImg;
        corrected += 1;
      }
    }
  }

  const missing = products.filter((p) => !p.imageUrl);
  const uniqueUrls = [...new Set(products.map((p) => p.imageUrl).filter(Boolean))];

  let validUniqueUrls = 0;
  const brokenUrls = [];
  for (const url of uniqueUrls) {
    try {
      const res = await axios.head(url, { timeout: 8000, maxRedirects: 3 });
      const ct = (res.headers['content-type'] || '').toLowerCase();
      if (res.status >= 200 && res.status < 400 && ct.startsWith('image/')) {
        validUniqueUrls += 1;
      } else {
        brokenUrls.push({ url, status: res.status, contentType: ct });
      }
    } catch (err) {
      brokenUrls.push({ url, error: err.message });
    }
  }

  // Check brand isolation for key grocery brands
  const brandSample = {};
  for (const b of ['Aashirvaad', 'Amul', 'ITC', 'Nestle', 'Tata', 'Britannia', 'Dabur', 'Fortune', 'Mother Dairy', "Haldiram's"]) {
    const sample = products.filter((p) => p.brand === b).slice(0, 2);
    brandSample[b] = sample.map((s) => ({ name: s.name, imageUrl: s.imageUrl }));
  }

  const report = {
    totalProductsChecked: products.length,
    totalImagesCorrected: corrected,
    uniqueImageUrls: uniqueUrls.length,
    validUniqueImageUrls: validUniqueUrls,
    brokenUrls,
    remainingWithoutImage: missing.length,
    brandSample,
  };

  console.log(JSON.stringify(report, null, 2));
  await mongoose.connection.close();
  if (missing.length > 0 || brokenUrls.length > 0) {
    process.exit(1);
  }
};

if (require.main === module) {
  const sync = process.argv.includes('--sync');
  run({ sync }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run };
