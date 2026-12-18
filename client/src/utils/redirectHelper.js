import api from '../services/api';

/**
 * Centralized safe external redirect utility.
 * Validates the listing URL via backend before opening in a new tab.
 */
export const openValidatedStoreUrl = async (listing, addToast) => {
  if (!listing) return;
  const targetUrl = listing.productUrl;

  if (!targetUrl && !listing._id) {
    if (addToast) addToast('Store product URL is unavailable.', 'error');
    return;
  }

  // Open tab synchronously within the user gesture to avoid browser popup blockers
  const popup = listing._id ? window.open('', '_blank') : null;
  if (popup) {
    popup.opener = null;
  }

  try {
    if (listing._id) {
      const res = await api.get(`/redirect/${listing._id}`);
      const validatedUrl = res.data?.data?.productUrl || targetUrl;
      if (popup && !popup.closed) {
        popup.location.replace(validatedUrl);
      } else {
        window.open(validatedUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }
  } catch (err) {
    if (popup && !popup.closed) {
      popup.close();
    }
    if (addToast) {
      addToast(err.response?.data?.message || 'Unable to verify store link.', 'error');
    }
    return;
  }

  window.open(targetUrl, '_blank', 'noopener,noreferrer');
};
