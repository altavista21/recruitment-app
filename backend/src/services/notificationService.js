const { Notification } = require('../models');
const logger = require('../config/logger');

const createNotification = async (userId, title, message, type = 'info', link = null) => {
  try {
    return await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      link,
    });
  } catch (error) {
    logger.error('Failed to create notification:', error);
    return null;
  }
};

module.exports = { createNotification };
