const axios = require('axios');
const Category = require('../models/Category');
const Store = require('../models/Store');
const Product = require('../models/Product');
const ProductListing = require('../models/ProductListing');
const ProductSpecification = require('../models/ProductSpecification');
const PriceHistory = require('../models/PriceHistory');
const ApiLog = require('../models/ApiLog');
const { validateRetailerUrl } = require('../utils/urlValidator');
const { normalizeText, compareVariantDetails } = require('./productMatchingService');

const SUPPORTED_IMPORT_CATEGORIES = [
  'smartphones',
  'laptops',
  'tablets',
  'monitors',
  'headphones',
  'earbuds',
  'smartwatches',
  'tvs',
  'home-appliances',
  'fashion',
  'gaming',
  'fruits',
  'vegetables',
  'dairy-products',
  'milk-and-milk-products',
  'rice-and-grains',
  'atta-and-flour',
  'pulses-and-dals',
  'edible-oils',
  'spices-and-masalas',
  'snacks',
  'biscuits-and-bakery',
  'beverages',
  'packaged-foods',
  'breakfast-items',
  'frozen-foods',
  'personal-care',
  'household-cleaning',
  'baby-care',
  'dry-fruits-and-nuts',
  'meat-and-seafood',
];

const COLOR_PATTERNS = [
  { regex: /\bicy\s*blue\b/i, label: 'Icy Blue' },
  { regex: /\bnavy\b/i, label: 'Navy' },
  { regex: /\bsilver\s*shadow\b/i, label: 'Silver Shadow' },
  { regex: /\bphantom\s*black\b/i, label: 'Phantom Black' },
  { regex: /\btitanium\s*gray\b/i, label: 'Titanium Gray' },
  { regex: /\bmint\b/i, label: 'Mint' },
  { regex: /\bblack\b/i, label: 'Black' },
  { regex: /\bwhite\b/i, label: 'White' },
  { regex: /\bsilver\b/i, label: 'Silver' },
  { regex: /\bblue\b/i, label: 'Blue' },
  { regex: /\bgold\b/i, label: 'Gold' },
  { regex: /\bgreen\b/i, label: 'Green' },
];

const extractVariantFromText = (text = '') => {
  const raw = String(text || '');
  const ramMatch = raw.match(/\b(\d{1,2})\s*gb\s*ram\b/i) || raw.match(/\b(8|12|16|24|32|64)\s*gb\b/i);
  const storageMatch =
    raw.match(/\b(128|256|512)\s*gb\b/i) ||
    raw.match(/\b(1|2)\s*tb\b/i);
  const screenMatch = raw.match(/\b(\d{2}(?:\.\d{1,2})?)\s*(?:-|\s)?(?:inch|inches|")\b/i);
  const connMatch = raw.match(/\b(5G|4G|LTE|Wi-Fi\s*6E?|WiFi|Bluetooth\s*5\.\d|ANC|Wired|Wireless)\b/i);
  const genMatch = raw.match(/\b((?:Gen|Series)\s*\d+|\d+(?:th|st|nd|rd)\s*Gen|M[1-4](?:\s*(?:Pro|Max))?)\b/i);

  let color = '';
  for (const cp of COLOR_PATTERNS) {
    if (cp.regex.test(raw)) {
      color = cp.label;
      break;
    }
  }

  return {
    ram: ramMatch ? `${ramMatch[1]}GB` : '',
    storage: storageMatch
      ? storageMatch[0].toUpperCase().replace(/\s+/g, '')
      : '',
    screenSize: screenMatch ? `${screenMatch[1]} inch` : '',
    connectivity: connMatch ? connMatch[1].trim() : '',
    generation: genMatch ? genMatch[1].trim() : '',
    color,
  };
};

const parseJsonLdProduct = (html = '') => {
  const matches = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const block of matches) {
    const inner = block.replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
    try {
      const parsed = JSON.parse(inner);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && (item['@type'] === 'Product' || item.offers)) {
          return item;
        }
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }
  return null;
};

const fetchRetailerOffer = async (rawUrl) => {
  const check = validateRetailerUrl(rawUrl);
  if (!check.valid) {
    throw new Error(check.reason);
  }

  const baseResult = {
    retailer: check.retailer,
    productUrl: check.fullUrl,
    normalizedUrl: check.normalizedUrl,
    productIdentifier: check.productIdentifier,
    variant: extractVariantFromText(check.fullUrl),
    dataSource: `live-${check.retailer.slug}`,
  };

  try {
    let response;
    if (process.env.SCRAPINGDOG_API_KEY) {
      response = await axios.get('https://api.scrapingdog.com/scrape', {
        params: {
          api_key: process.env.SCRAPINGDOG_API_KEY,
          url: check.fullUrl,
          dynamic: 'false',
        },
        timeout: 15000,
        validateStatus: () => true,
      });
    } else {
      response = await axios.get(check.fullUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-IN,en;q=0.9',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        timeout: 12000,
        maxRedirects: 5,
        validateStatus: () => true,
      });
    }

    const html = typeof response.data === 'string' ? response.data : '';
    const ldProduct = parseJsonLdProduct(html);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const ogImgMatch =
      html.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
      html.match(/content=["']([^"']+)["']\s+property=["']og:image["']/i);

    const hasBotBlock =
      response.status === 403 ||
      response.status === 429 ||
      response.status === 503 ||
      (!ldProduct && /captcha|robot|automated access|verify you are human|access denied/i.test(html));

    if (hasBotBlock || !ldProduct || !ldProduct.offers) {
      const missingCredHint =
        check.retailer.slug === 'amazon-in'
          ? 'Configure AMAZON_CREATORS_ACCESS_KEY & AMAZON_CREATORS_SECRET_KEY (or SCRAPINGDOG_API_KEY) in .env.'
          : 'Configure SCRAPINGDOG_API_KEY (or BRIGHTDATA_API_KEY / APIFY_API_TOKEN) in .env.';
      const reason =
        response.status === 403
          ? `${check.retailer.name} returned HTTP 403 (automated access restricted). ${missingCredHint}`
          : !ldProduct
            ? `${check.retailer.name} returned a bot/CAPTCHA check without structured price data. ${missingCredHint}`
            : `${check.retailer.name} did not expose structured offer pricing.`;

      await ApiLog.create({
        provider: check.retailer.slug,
        endpoint: check.normalizedUrl,
        status: 'failure',
        errorMessage: reason,
      }).catch(() => {});

      return {
        ...baseResult,
        title: titleMatch?.[1]?.trim() || '',
        price: null,
        mrp: null,
        deliveryCharge: null,
        availability: 'price_unavailable',
        priceStatus: 'unavailable',
        statusReason: reason,
        imageUrl: ogImgMatch?.[1] || '',
      };
    }

    const offer = Array.isArray(ldProduct.offers) ? ldProduct.offers[0] : ldProduct.offers;
    const rawPrice = Number(offer?.price);
    const hasPrice = Number.isFinite(rawPrice) && rawPrice > 0;
    const rawMrp = Number(offer?.highPrice);
    const mrp = Number.isFinite(rawMrp) && rawMrp >= rawPrice ? rawMrp : null;
    const shipVal = offer?.shippingDetails?.shippingRate?.value;
    const deliveryCharge =
      shipVal !== undefined && shipVal !== null && Number.isFinite(Number(shipVal))
        ? Number(shipVal)
        : null;

    const availUrl = String(offer?.availability || '');
    const availability = !hasPrice
      ? 'price_unavailable'
      : /OutOfStock/i.test(availUrl)
        ? 'out_of_stock'
        : /LimitedAvailability/i.test(availUrl)
          ? 'low_stock'
          : 'in_stock';

    const extractedImage = Array.isArray(ldProduct.image)
      ? ldProduct.image[0]
      : ldProduct.image || ogImgMatch?.[1] || '';

    const ldVariant = extractVariantFromText(`${ldProduct.name || ''} ${ldProduct.description || ''} ${check.fullUrl}`);
    if (ldProduct.color && !ldVariant.color) {
      ldVariant.color = String(ldProduct.color).trim();
    }

    await ApiLog.create({
      provider: check.retailer.slug,
      endpoint: check.normalizedUrl,
      status: 'success',
    }).catch(() => {});

    return {
      ...baseResult,
      title: ldProduct.name || titleMatch?.[1]?.trim() || '',
      brand: ldProduct.brand?.name || ldProduct.brand || '',
      description: ldProduct.description || '',
      price: hasPrice ? rawPrice : null,
      mrp,
      deliveryCharge,
      availability,
      priceStatus: hasPrice ? 'verified_live' : 'unavailable',
      statusReason: hasPrice ? '' : `${check.retailer.name} did not provide a valid numeric price.`,
      imageUrl: extractedImage,
      rating: ldProduct.aggregateRating?.ratingValue ? Number(ldProduct.aggregateRating.ratingValue) : null,
      variant: ldVariant,
      dataSource: 'live-url-extractor',
    };
  } catch (err) {
    await ApiLog.create({
      provider: check.retailer.slug,
      endpoint: check.normalizedUrl,
      status: 'failure',
      errorMessage: err.message,
    }).catch(() => {});

    return {
      ...baseResult,
      price: null,
      mrp: null,
      deliveryCharge: null,
      availability: 'price_unavailable',
      priceStatus: 'unavailable',
      statusReason: `Network error contacting ${check.retailer.name}: ${err.message}`,
      imageUrl: '',
    };
  }
};

const recalculateProductPricesFromListings = async (product) => {
  const allListings = await ProductListing.find({ productId: product._id });
  const verifiedPrices = allListings
    .filter(
      (l) =>
        l.price !== null &&
        l.price !== undefined &&
        Number(l.price) > 0 &&
        l.availability !== 'price_unavailable' &&
        l.availability !== 'out_of_stock'
    )
    .map((l) => Number(l.price));

  if (verifiedPrices.length > 0) {
    const minP = Math.min(...verifiedPrices);
    const maxP = Math.max(...verifiedPrices);
    const avgP = Math.round(verifiedPrices.reduce((s, p) => s + p, 0) / verifiedPrices.length);
    product.currentBestPrice = minP;
    product.lowestPrice = product.lowestPrice > 0 ? Math.min(product.lowestPrice, minP) : minP;
    product.highestPrice = Math.max(product.highestPrice || 0, maxP);
    product.averagePrice = avgP;
  } else {
    product.currentBestPrice = null;
  }
  await product.save();
  return allListings;
};

const importAndCompareUrls = async ({
  productName,
  brand,
  modelNumber = '',
  categorySlug = 'smartphones',
  ram = '',
  storage = '',
  color = '',
  size = '',
  isGrocery = null,
  quantity = 1,
  unit = 'unit',
  urls = [],
}) => {
  if (!SUPPORTED_IMPORT_CATEGORIES.includes(categorySlug)) {
    throw new Error(`Unsupported categorySlug "${categorySlug}". Supported: ${SUPPORTED_IMPORT_CATEGORIES.join(', ')}`);
  }
  if (!Array.isArray(urls) || urls.length === 0) {
    throw new Error('At least one retailer URL is required.');
  }

  const offers = [];
  for (const url of urls) {
    const offer = await fetchRetailerOffer(url);
    offers.push(offer);
  }

  // Verify strict variant consistency (RAM, storage, screenSize, connectivity, generation)
  const expectedVariant = { ram, storage };
  for (const offer of offers) {
    const cmp = compareVariantDetails(expectedVariant, offer.variant || {});
    if (!cmp.strictMatch) {
      const first = cmp.conflicts[0];
      throw new Error(
        `${first.field} mismatch on ${offer.retailer.name}: expected ${first.expected}, found ${first.actual}`
      );
    }
  }

  const categoryDoc = await Category.findOne({ slug: categorySlug });
  if (!categoryDoc) {
    throw new Error(`Category "${categorySlug}" not found in database.`);
  }

  const verifiedOfferWithMeta = offers.find((o) => o.priceStatus === 'verified_live') || offers[0];
  const resolvedBrand = brand || verifiedOfferWithMeta.brand || 'Generic';
  const resolvedName = productName || verifiedOfferWithMeta.title || 'Imported Product';
  const resolvedImage = offers.find((o) => o.imageUrl)?.imageUrl || '';
  const resolvedDescription =
    offers.find((o) => o.description)?.description ||
    `${resolvedName}${ram ? ` (${ram} RAM` : ''}${storage ? `, ${storage} Storage)` : ''}`;

  const canonicalSlug = `${resolvedBrand}-${resolvedName}-${ram}-${storage}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const verifiedPrices = offers
    .filter((o) => o.price !== null && o.price > 0 && o.availability !== 'out_of_stock')
    .map((o) => o.price);
  const initialBest = verifiedPrices.length > 0 ? Math.min(...verifiedPrices) : null;

  const resolvedIsGrocery = isGrocery !== null ? Boolean(isGrocery) : Boolean(categoryDoc.isGrocery);

  let product = await Product.findOne({ slug: canonicalSlug });
  if (!product) {
    product = await Product.create({
      name: resolvedName,
      slug: canonicalSlug,
      brand: resolvedBrand,
      modelNumber: modelNumber || canonicalSlug.toUpperCase().slice(0, 18),
      category: categoryDoc._id,
      categorySlug,
      description: resolvedDescription,
      imageUrl: resolvedImage,
      variant: {
        color: color || verifiedOfferWithMeta.variant?.color || '',
        ram: ram || verifiedOfferWithMeta.variant?.ram || '',
        storage: storage || verifiedOfferWithMeta.variant?.storage || '',
        size: size || (resolvedIsGrocery ? `${quantity} ${unit}` : ''),
      },
      currentBestPrice: initialBest,
      lowestPrice: initialBest ?? 0,
      highestPrice: verifiedPrices.length > 0 ? Math.max(...verifiedPrices) : 0,
      averagePrice: initialBest ?? 0,
      currency: 'INR',
      popularityScore: 99,
      isTrending: !resolvedIsGrocery,
      isGrocery: resolvedIsGrocery,
      quantity: Number(quantity) || 1,
      unit: unit || 'unit',
      tags: [resolvedBrand, categoryDoc.name, ram, storage, size].filter(Boolean),
      dataSource: 'live-url-import',
      isSampleData: false,
    });
  } else {
    if (resolvedImage && !product.imageUrl) {
      product.imageUrl = resolvedImage;
      await product.save();
    }
  }

  await ProductSpecification.findOneAndUpdate(
    { productId: product._id },
    {
      $set: {
        productId: product._id,
        categorySlug,
        specs: {
          Brand: resolvedBrand,
          Model: resolvedName,
          ...(ram ? { RAM: ram } : {}),
          ...(storage ? { Storage: storage } : {}),
          Category: categoryDoc.name,
        },
        highlights: [ram && `${ram} RAM`, storage && `${storage} Storage`, 'Live Multi-Store Comparison'].filter(Boolean),
      },
    },
    { upsert: true }
  );

  const distinctColors = [...new Set(offers.map((o) => o.variant?.color).filter(Boolean))];
  const savedListings = [];

  for (const offer of offers) {
    const store = await Store.findOne({ slug: offer.retailer.slug });
    if (!store) continue;

    const offerColor = offer.variant?.color || '';
    const variantNote =
      distinctColors.length > 1 && offerColor
        ? `Color variant: ${offerColor} (stores carry different colors)`
        : offerColor
          ? `Color: ${offerColor}`
          : '';

    const discount =
      offer.price && offer.mrp && offer.mrp > offer.price
        ? Math.round(((offer.mrp - offer.price) / offer.mrp) * 100)
        : 0;

    const listing = await ProductListing.findOneAndUpdate(
      { productId: product._id, storeId: store._id },
      {
        $set: {
          productId: product._id,
          storeId: store._id,
          storeName: store.name,
          productName: offer.title || resolvedName,
          modelNumber: product.modelNumber,
          price: offer.price,
          mrp: offer.mrp,
          discount,
          currency: 'INR',
          imageUrl: offer.imageUrl || resolvedImage,
          productUrl: offer.productUrl,
          sellerName: store.name,
          availability: offer.availability,
          priceStatus: offer.priceStatus,
          statusReason: offer.statusReason || '',
          ...(offer.priceStatus === 'verified_live' && offer.price > 0
            ? { lastVerifiedPrice: offer.price, lastVerifiedAt: new Date() }
            : {}),
          variant: {
            color: offerColor,
            ram: offer.variant?.ram || ram,
            storage: offer.variant?.storage || storage,
          },
          variantNote,
          rating: offer.rating ?? null,
          deliveryCharge: offer.deliveryCharge ?? null,
          estimatedDeliveryDays: null,
          lastUpdated: new Date(),
          dataSource: offer.dataSource,
          isSampleData: false,
        },
      },
      { upsert: true, new: true }
    );
    savedListings.push(listing);

    if (offer.priceStatus === 'verified_live' && offer.price > 0) {
      await PriceHistory.create({
        productId: product._id,
        storeId: store._id,
        price: offer.price,
        currency: 'INR',
        availability: offer.availability,
        checkedAt: new Date(),
        dataSource: 'live-url-extractor',
      });
    }
  }

  await recalculateProductPricesFromListings(product);

  return {
    product,
    listings: savedListings,
    offersSummary: offers.map((o) => ({
      store: o.retailer.name,
      price: o.price,
      priceStatus: o.priceStatus,
      availability: o.availability,
      variant: o.variant,
      statusReason: o.statusReason,
    })),
  };
};

const refreshProductLivePrices = async (productId) => {
  const product = await Product.findById(productId);
  if (!product) throw new Error('Product not found');
  const listings = await ProductListing.find({ productId: product._id }).populate('storeId');
  const urls = listings.map((l) => l.productUrl).filter(Boolean);
  if (urls.length === 0) {
    throw new Error('No store URLs found for this product.');
  }

  return importAndCompareUrls({
    productName: product.name,
    brand: product.brand,
    modelNumber: product.modelNumber,
    categorySlug: product.categorySlug,
    ram: product.variant?.ram || '',
    storage: product.variant?.storage || '',
    color: product.variant?.color || '',
    urls,
  });
};

module.exports = {
  SUPPORTED_IMPORT_CATEGORIES,
  extractVariantFromText,
  fetchRetailerOffer,
  importAndCompareUrls,
  refreshProductLivePrices,
};
