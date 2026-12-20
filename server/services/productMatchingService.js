const normalizeText = (val = '') =>
  String(val)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STRICT_VARIANT_KEYS = ['ram', 'storage', 'screenSize', 'connectivity', 'generation', 'size'];

const variantsMatch = (v1 = {}, v2 = {}, { ignoreColor = false } = {}) => {
  const keys = ignoreColor ? STRICT_VARIANT_KEYS : [...STRICT_VARIANT_KEYS, 'color'];
  for (const key of keys) {
    const a = normalizeText(v1[key]);
    const b = normalizeText(v2[key]);
    if (a && b && a !== b) {
      return false;
    }
  }
  return true;
};

const compareVariantDetails = (v1 = {}, v2 = {}) => {
  const conflicts = [];
  for (const key of STRICT_VARIANT_KEYS) {
    const a = normalizeText(v1[key]);
    const b = normalizeText(v2[key]);
    if (a && b && a !== b) {
      conflicts.push({ field: key, expected: v1[key], actual: v2[key] });
    }
  }
  const c1 = normalizeText(v1.color);
  const c2 = normalizeText(v2.color);
  const colorDiffers = Boolean(c1 && c2 && c1 !== c2);
  return {
    strictMatch: conflicts.length === 0,
    conflicts,
    colorDiffers,
    colorNote: colorDiffers ? `Color differs (${v1.color} vs ${v2.color})` : '',
  };
};

/**
 * Matches an incoming store listing against an existing canonical product.
 * Ensures different model numbers or strict variants (RAM/storage/screenSize/connectivity/generation) are never merged.
 */
const matchProduct = (candidate, existingProducts) => {
  const candidateBrand = normalizeText(candidate.brand);
  const candidateModel = normalizeText(candidate.modelNumber);
  const candidateEan = normalizeText(candidate.eanOrAsin);
  const candidateName = normalizeText(candidate.name);

  for (const product of existingProducts) {
    const prodBrand = normalizeText(product.brand);
    const prodModel = normalizeText(product.modelNumber);
    const prodEan = normalizeText(product.eanOrAsin);

    if (prodBrand !== candidateBrand) {
      continue;
    }

    if (!variantsMatch(candidate.variant, product.variant, { ignoreColor: true })) {
      continue;
    }

    const colorDiffers =
      normalizeText(candidate.variant?.color) &&
      normalizeText(product.variant?.color) &&
      normalizeText(candidate.variant?.color) !== normalizeText(product.variant?.color);

    if (candidateEan && prodEan && candidateEan === prodEan) {
      return { matched: true, product, confidence: 1.0, reason: 'eanOrAsin', colorDiffers };
    }

    if (candidateModel && prodModel && candidateModel === prodModel) {
      return { matched: true, product, confidence: 0.95, reason: 'brand+modelNumber+variant', colorDiffers };
    }

    const prodName = normalizeText(product.name);
    if (candidateName && prodName && candidateName === prodName) {
      return { matched: true, product, confidence: 0.9, reason: 'brand+exactName+variant', colorDiffers };
    }
  }

  return { matched: false, product: null, confidence: 0, reason: 'no_match', colorDiffers: false };
};

module.exports = {
  normalizeText,
  variantsMatch,
  compareVariantDetails,
  matchProduct,
};
