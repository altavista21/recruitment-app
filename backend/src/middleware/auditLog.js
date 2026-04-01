const { AuditLog } = require('../models');
const logger = require('../config/logger');

const createAuditLog = async (userId, action, resourceType, resourceId, details, req) => {
  try {
    await AuditLog.create({
      user_id: userId,
      action,
      resource_type: resourceType,
      resource_id: resourceId,
      details,
      ip_address: req ? (req.ip || req.connection.remoteAddress) : null,
      user_agent: req ? req.get('User-Agent') : null,
    });
  } catch (error) {
    logger.error('Failed to create audit log:', error);
  }
};

module.exports = { createAuditLog };
