const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.',
      });
    }

    // 简化的 token 验证
    if (token.startsWith('token_')) {
      const userId = parseInt(token.split('_')[1]);
      req.user = { id: userId };
      return next();
    }

    res.status(401).json({
      success: false,
      error: 'Invalid token.',
    });
  } catch (error) {
    logger.error('Authentication error:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid token.',
    });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (token && token.startsWith('token_')) {
      const userId = parseInt(token.split('_')[1]);
      req.user = { id: userId };
    }

    next();
  } catch (error) {
    next();
  }
};

module.exports = { auth, optionalAuth };