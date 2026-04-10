const usageService = require('../services/UsageService');
const logger = require('../utils/logger');

// 开始使用
const startUsage = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await usageService.startUsage(userId);

    res.json({
      success: true,
      message: result.message,
      data: {
        sessionId: result.sessionId,
      },
    });
  } catch (error) {
    logger.error('Start usage error:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to start usage',
    });
  }
};

// 停止使用
const stopUsage = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID is required',
      });
    }

    const result = await usageService.stopUsage(sessionId);

    res.json({
      success: true,
      message: result.message,
      data: {
        duration: result.duration,
      },
    });
  } catch (error) {
    logger.error('Stop usage error:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to stop usage',
    });
  }
};

// 获取使用统计
const getUsageStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      startDate,
      endDate,
      limit = 100,
      offset = 0,
    } = req.query;

    const result = await usageService.getUsageStats(userId, {
      startDate,
      endDate,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Get usage stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get usage stats',
    });
  }
};

// 检查用户余额
const checkCredits = async (req, res) => {
  try {
    const userId = req.user.id;

    const credits = await usageService.checkUserCredits(userId);

    res.json({
      success: true,
      data: credits,
    });
  } catch (error) {
    logger.error('Check credits error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check credits',
    });
  }
};

// 获取活跃会话
const getActiveSessions = async (req, res) => {
  try {
    const userId = req.user.id;

    const sessions = usageService.getActiveSessions(userId);

    res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    logger.error('Get active sessions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get active sessions',
    });
  }
};

// 代理请求
const proxyRequest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { sessionId, path, method = 'GET', data } = req.body;

    if (!sessionId || !path) {
      return res.status(400).json({
        success: false,
        error: 'Session ID and path are required',
      });
    }

    const options = {
      timeout: req.body.timeout || 30000,
    };

    const response = await usageService.proxyRequest(userId, sessionId, path, method, data, options);

    res.json({
      success: true,
      data: response,
    });
  } catch (error) {
    logger.error('Proxy request error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Proxy request failed',
    });
  }
};

// 获取使用历史
const getUsageHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      page = 1,
      limit = 20,
      startDate,
      endDate,
      status,
    } = req.query;

    const offset = (page - 1) * limit;
    const where = { user_id: userId };

    if (startDate) {
      where.used_at = { $gte: new Date(startDate) };
    }
    if (endDate) {
      where.used_at = { $lte: new Date(endDate) };
      if (startDate) {
        where.used_at = { $gte: new Date(startDate), $lte: new Date(endDate) };
      }
    }
    if (status) {
      where.status = status;
    }

    const { count, rows: records } = await global.sequelize.models.UsageRecord.findAndCountAll({
      where,
      order: [['used_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: {
        records,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get usage history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get usage history',
    });
  }
};

// 获取月度使用统计
const getMonthlyUsage = async (req, res) => {
  try {
    const userId = req.user.id;

    const monthlyUsage = await usageService.getMonthlyUsage(userId);

    res.json({
      success: true,
      data: monthlyUsage,
    });
  } catch (error) {
    logger.error('Get monthly usage error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monthly usage',
    });
  }
};

// 自动停止使用（用于超时）
const autoStopUsage = async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID is required',
      });
    }

    await usageService.stopUsage(sessionId);

    res.json({
      success: true,
      message: 'Session auto-stopped',
    });
  } catch (error) {
    logger.error('Auto stop usage error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to auto-stop usage',
    });
  }
};

module.exports = {
  startUsage,
  stopUsage,
  getUsageStats,
  checkCredits,
  getActiveSessions,
  proxyRequest,
  getUsageHistory,
  getMonthlyUsage,
  autoStopUsage,
};