import api from '../services/api';

/**
 * Centralized safe external redirect utility.
 * Validates the listing URL via backend before opening in a new tab.
 */
export const openValidatedStoreUrl = async (listing, addToast) => {
  if (!listing) return;
  const targetUrl = listing.productUrl;

  if (!targetUrl) {
    if (addToast) addToast('Store product URL is unavailable.', 'error');
    return;
  }

  try {
    if (listing._id) {
      const res = await api.get(`/redirect/${listing._id}`);
      const validatedUrl = res.data?.data?.productUrl || targetUrl;
      window.open(validatedUrl, '_blank', 'noopener,noreferrer');
      return;
    }
  } catch (err) {
    if (addToast) {
      addToast(err.response?.data?.message || 'Unable to verify store link.', 'error');
    }
    return;
  }

  window.open(targetUrl, '_blank', 'noopener,noreferrer');
};
