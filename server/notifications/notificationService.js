const nodemailer = require('nodemailer');
const Notification = require('../models/Notification');
const User = require('../models/User');
const logger = require('../utils/logger');

let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const getSocketIO = () => ioInstance;

const createTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendPriceNotification = async ({
  userId,
  productId,
  alertId = null,
  title,
  message,
  eventKey,
  channels = { inApp: true, email: false },
  meta = {},
}) => {
  try {
    // Prevent duplicate notifications for the same price event
    if (eventKey) {
      const existing = await Notification.findOne({ userId, eventKey });
      if (existing) {
        return null;
      }
    }

    const notification = await Notification.create({
      userId,
      productId,
      alertId,
      type: 'price_alert',
      title,
      message,
      eventKey,
      meta,
    });

    if (channels.inApp && ioInstance) {
      ioInstance.to(`user:${userId}`).emit('notification:new', notification);
    }

    if (channels.email) {
      const user = await User.findById(userId).select('email name preferences');
      if (user && user.preferences?.emailAlerts !== false) {
        const transporter = createTransporter();
        if (transporter) {
          await transporter.sendMail({
            from: process.env.EMAIL_FROM || 'noreply@pricetrack.local',
            to: user.email,
            subject: `[PriceTrack] ${title}`,
            text: `Hello ${user.name},\n\n${message}\n\nVisit PriceTrack to review the latest comparison.`,
          });
        }
      }
    }

    return notification;
  } catch (error) {
    logger.error('Failed to send notification', { message: error.message });
    return null;
  }
};

module.exports = {
  setSocketIO,
  getSocketIO,
  sendPriceNotification,
};
