const net = require('net');

const APPROVED_RETAILERS = {
  'amazon.in': { slug: 'amazon-in', name: 'Amazon India' },
  'www.amazon.in': { slug: 'amazon-in', name: 'Amazon India' },
  'flipkart.com': { slug: 'flipkart', name: 'Flipkart' },
  'www.flipkart.com': { slug: 'flipkart', name: 'Flipkart' },
  'myntra.com': { slug: 'myntra', name: 'Myntra' },
  'www.myntra.com': { slug: 'myntra', name: 'Myntra' },
  'croma.com': { slug: 'croma', name: 'Croma' },
  'www.croma.com': { slug: 'croma', name: 'Croma' },
  'reliancedigital.in': { slug: 'reliance-digital', name: 'Reliance Digital' },
  'www.reliancedigital.in': { slug: 'reliance-digital', name: 'Reliance Digital' },
  'bigbasket.com': { slug: 'bigbasket', name: 'BigBasket' },
  'www.bigbasket.com': { slug: 'bigbasket', name: 'BigBasket' },
  'jiomart.com': { slug: 'jiomart', name: 'JioMart' },
  'www.jiomart.com': { slug: 'jiomart', name: 'JioMart' },
  'blinkit.com': { slug: 'blinkit', name: 'Blinkit' },
  'www.blinkit.com': { slug: 'blinkit', name: 'Blinkit' },
  'zeptonow.com': { slug: 'zepto', name: 'Zepto' },
  'www.zeptonow.com': { slug: 'zepto', name: 'Zepto' },
  'swiggy.com': { slug: 'swiggy-instamart', name: 'Swiggy Instamart' },
  'www.swiggy.com': { slug: 'swiggy-instamart', name: 'Swiggy Instamart' },
  'firstcry.com': { slug: 'firstcry', name: 'FirstCry' },
  'www.firstcry.com': { slug: 'firstcry', name: 'FirstCry' },
  'licious.in': { slug: 'licious', name: 'Licious' },
  'www.licious.in': { slug: 'licious', name: 'Licious' },
  'freshtohome.com': { slug: 'freshtohome', name: 'FreshToHome' },
  'www.freshtohome.com': { slug: 'freshtohome', name: 'FreshToHome' },
};

const isPrivateOrLocalHost = (hostname = '') => {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  if (net.isIP(lower)) {
    const parts = lower.split('.').map(Number);
    if (parts.length === 4) {
      if (parts[0] === 10 || parts[0] === 127) return true;
      if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
      if (parts[0] === 192 && parts[1] === 168) return true;
      if (parts[0] === 169 && parts[1] === 254) return true;
    }
    return true; // block raw IPv6/other IPs
  }
  return false;
};

const validateRetailerUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, reason: 'URL is required.' };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch (_err) {
    return { valid: false, reason: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'Only HTTP and HTTPS URLs are supported.' };
  }

  if (isPrivateOrLocalHost(parsed.hostname)) {
    return { valid: false, reason: 'Local or private network addresses are blocked.' };
  }

  const retailer = APPROVED_RETAILERS[parsed.hostname.toLowerCase()];
  if (!retailer) {
    return {
      valid: false,
      reason: `Unsupported retailer domain: ${parsed.hostname}. Supported: Amazon India, Flipkart, Myntra, Croma, Reliance Digital, BigBasket, JioMart, Blinkit, Zepto, Swiggy.`,
    };
  }

  // Extract product identifier if present
  let productIdentifier = '';
  const asinMatch = parsed.pathname.match(/\/dp\/([A-Z0-9]{10})/i);
  if (asinMatch) productIdentifier = asinMatch[1].toUpperCase();
  const flipkartMatch = parsed.pathname.match(/\/p\/(itm[a-z0-9]+)/i);
  if (flipkartMatch) productIdentifier = flipkartMatch[1];

  const normalizedUrl = `${parsed.protocol}//${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, '');

  return {
    valid: true,
    normalizedUrl,
    fullUrl: parsed.toString(),
    hostname: parsed.hostname.toLowerCase(),
    retailer,
    productIdentifier,
  };
};

const buildRetailerSearchUrl = (storeSlug, queryText = '') => {
  const q = encodeURIComponent(String(queryText || '').trim());
  if (!q) return '';
  switch (storeSlug) {
    case 'amazon-in':
      return `https://www.amazon.in/s?k=${q}`;
    case 'flipkart':
      return `https://www.flipkart.com/search?q=${q}`;
    case 'myntra':
      return `https://www.myntra.com/${q}`;
    case 'croma':
      return `https://www.croma.com/searchB?q=${q}%3Arelevance`;
    case 'reliance-digital':
      return `https://www.reliancedigital.in/search?q=${q}`;
    case 'bigbasket':
      return `https://www.bigbasket.com/ps/?q=${q}`;
    case 'jiomart':
      return `https://www.jiomart.com/search/${q}`;
    case 'blinkit':
      return `https://blinkit.com/s/?q=${q}`;
    case 'zepto':
      return `https://www.zeptonow.com/search?query=${q}`;
    case 'swiggy-instamart':
      return `https://www.swiggy.com/instamart/search?custom_back=true&query=${q}`;
    case 'firstcry':
      return `https://www.firstcry.com/search?q=${q}`;
    case 'licious':
      return `https://www.licious.in/search?q=${q}`;
    case 'freshtohome':
      return `https://www.freshtohome.com/search?q=${q}`;
    default:
      return '';
  }
};

module.exports = {
  APPROVED_RETAILERS,
  isPrivateOrLocalHost,
  validateRetailerUrl,
  buildRetailerSearchUrl,
};
