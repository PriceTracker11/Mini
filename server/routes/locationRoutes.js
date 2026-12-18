const express = require('express');
const axios = require('axios');
const router = express.Router();
const UserLocation = require('../models/UserLocation');
const { protect } = require('../middleware/auth');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

// Reverse geocode coordinates (no forced permission; user confirms detected location)
router.get('/reverse-geocode', async (req, res, next) => {
  try {
    const { lat, lon } = req.query;
    if (!lat || !lon) {
      return next(new AppError('Latitude and longitude are required', 400));
    }

    try {
      const response = await axios.get(env.geocodingApiUrl, {
        params: { format: 'jsonv2', lat, lon, addressdetails: 1 },
        headers: { 'User-Agent': 'PriceTrack-College-Project/1.0' },
        timeout: 5000,
      });
      const addr = response.data?.address || {};
      return sendSuccess(
        res,
        {
          pincode: addr.postcode || '',
          city: addr.city || addr.town || addr.village || addr.county || '',
          state: addr.state || '',
          locality: addr.suburb || addr.neighbourhood || addr.road || '',
          country: addr.country || 'India',
          displayName: response.data?.display_name || '',
          requiresConfirmation: true,
        },
        'Location detected. Please confirm or edit your PIN code.'
      );
    } catch (_err) {
      return sendSuccess(
        res,
        {
          pincode: '',
          city: '',
          state: '',
          locality: '',
          country: 'India',
          requiresConfirmation: true,
          unavailable: true,
        },
        'Reverse geocoding unavailable. Please enter your PIN code manually.'
      );
    }
  } catch (error) {
    next(error);
  }
});

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const locations = await UserLocation.find({ userId: req.user._id })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean();
    return sendSuccess(res, { locations }, 'Saved locations retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { label, pincode, city, state, locality, country, latitude, longitude, isDefault } = req.body;
    if (!pincode || !String(pincode).trim()) {
      return next(new AppError('PIN code is required', 400));
    }

    const existingCount = await UserLocation.countDocuments({ userId: req.user._id });
    const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

    if (shouldBeDefault) {
      await UserLocation.updateMany({ userId: req.user._id }, { isDefault: false });
    }

    const location = await UserLocation.create({
      userId: req.user._id,
      label: label || 'Home',
      pincode: String(pincode).trim(),
      city: city || '',
      state: state || '',
      locality: locality || '',
      country: country || 'India',
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      isConfirmed: true,
      isDefault: shouldBeDefault,
    });

    return sendSuccess(res, { location }, 'Delivery location saved', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const location = await UserLocation.findOne({ _id: req.params.id, userId: req.user._id });
    if (!location) {
      return next(new AppError('Location not found', 404));
    }

    const { label, pincode, city, state, locality, isDefault } = req.body;
    if (label !== undefined) location.label = label;
    if (pincode !== undefined) location.pincode = String(pincode).trim();
    if (city !== undefined) location.city = city;
    if (state !== undefined) location.state = state;
    if (locality !== undefined) location.locality = locality;
    if (isDefault) {
      await UserLocation.updateMany({ userId: req.user._id }, { isDefault: false });
      location.isDefault = true;
    }
    await location.save();

    return sendSuccess(res, { location }, 'Location updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await UserLocation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    return sendSuccess(res, null, 'Location deleted');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
