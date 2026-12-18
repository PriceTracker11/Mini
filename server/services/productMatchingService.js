const normalizeText = (val = '') =>
  String(val)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const variantsMatch = (v1 = {}, v2 = {}) => {
  const keys = ['color', 'size', 'storage', 'ram'];
  for (const key of keys) {
    const a = normalizeText(v1[key]);
    const b = normalizeText(v2[key]);
    if (a && b && a !== b) {
      return false;
    }
  }
  return true;
};

/**
 * Matches an incoming store listing against an existing canonical product.
 * Ensures different model numbers or variants (storage/color/size) are never merged.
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

    if (!variantsMatch(candidate.variant, product.variant)) {
      continue;
    }

    if (candidateEan && prodEan && candidateEan === prodEan) {
      return { matched: true, product, confidence: 1.0, reason: 'eanOrAsin' };
    }

    if (candidateModel && prodModel && candidateModel === prodModel) {
      return { matched: true, product, confidence: 0.95, reason: 'brand+modelNumber+variant' };
    }

    const prodName = normalizeText(product.name);
    if (candidateName && prodName && candidateName === prodName) {
      return { matched: true, product, confidence: 0.9, reason: 'brand+exactName+variant' };
    }
  }

  return { matched: false, product: null, confidence: 0, reason: 'no_match' };
};

module.exports = {
  normalizeText,
  variantsMatch,
  matchProduct,
};
