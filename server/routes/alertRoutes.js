const express = require('express');
const router = express.Router();
const PriceAlert = require('../models/PriceAlert');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const alerts = await PriceAlert.find({ userId: req.user._id })
      .populate('productId', 'name brand currentBestPrice imageUrl currency')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { alerts }, 'Price alerts retrieved');
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { productId, condition = 'target_reached', targetPrice, channels } = req.body;
    if (!productId) {
      return next(new AppError('productId is required', 400));
    }

    const alert = await PriceAlert.create({
      userId: req.user._id,
      productId,
      condition,
      targetPrice: targetPrice || null,
      channels: {
        inApp: channels?.inApp !== undefined ? Boolean(channels.inApp) : true,
        email: Boolean(channels?.email),
        browser: Boolean(channels?.browser),
      },
      isActive: true,
    });

    const populated = await PriceAlert.findById(alert._id).populate(
      'productId',
      'name brand currentBestPrice imageUrl currency'
    );
    return sendSuccess(res, { alert: populated }, 'Price alert created', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/:id/toggle', async (req, res, next) => {
  try {
    const alert = await PriceAlert.findOne({ _id: req.params.id, userId: req.user._id });
    if (!alert) {
      return next(new AppError('Alert not found', 404));
    }
    alert.isActive = !alert.isActive;
    await alert.save();
    return sendSuccess(res, { alert }, 'Alert status updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await PriceAlert.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    return sendSuccess(res, null, 'Price alert deleted');
  } catch (error) {
    next(error);
  }
});

// Notifications endpoints
router.get('/notifications/all', async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    return sendSuccess(res, { notifications, unreadCount }, 'Notifications retrieved');
  } catch (error) {
    next(error);
  }
});

router.put('/notifications/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );
    return sendSuccess(res, { notification }, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
});

router.put('/notifications/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    return sendSuccess(res, null, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
