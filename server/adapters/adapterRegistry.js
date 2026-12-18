const amazonAdapter = require('./amazon/amazonAdapter');
const flipkartAdapter = require('./flipkart/flipkartAdapter');
const myntraAdapter = require('./myntra/myntraAdapter');
const otherStores = require('./otherStores/otherStoresAdapter');

const adapters = {
  'amazon-in': amazonAdapter,
  flipkart: flipkartAdapter,
  myntra: myntraAdapter,
  croma: otherStores.croma,
  'reliance-digital': otherStores.relianceDigital,
  bigbasket: otherStores.bigbasket,
  jiomart: otherStores.jiomart,
};

const getAdapter = (storeSlug) => adapters[storeSlug] || null;

const getAllAdapters = () => adapters;

module.exports = {
  getAdapter,
  getAllAdapters,
};
