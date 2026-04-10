const AccountService = require('../services/accountService');
const logger = require('../utils/logger');

// 获取账号列表
const getAccounts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      search,
    } = req.query;

    const result = await AccountService.getAccounts({
      page: parseInt(page),
      limit: parseInt(limit),
      status,
      search,
      userId: req.user.id,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Get accounts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get accounts',
    });
  }
};

// 导入账号
const importAccounts = async (req, res) => {
  try {
    const { accounts } = req.body;

    if (!accounts || !Array.isArray(accounts)) {
      return res.status(400).json({
        success: false,
        error: 'Accounts data is required and must be an array',
      });
    }

    // 解析上传的文件（如果是文件上传）
    if (req.file) {
      // 这里应该处理文件上传逻辑
      // 现在使用直接的数组
    }

    const result = await AccountService.importAccounts(accounts, req.user.id);

    res.json({
      success: true,
      message: 'Accounts imported successfully',
      data: result,
    });
  } catch (error) {
    logger.error('Import accounts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to import accounts',
    });
  }
};

// 更新账号
const updateAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, password_hash, status, cookie, user_agent } = req.body;

    const updates = {};
    if (email) updates.email = email;
    if (password_hash) updates.password_hash = password_hash;
    if (status) updates.status = status;
    if (cookie) updates.cookie = cookie;
    if (user_agent) updates.user_agent = user_agent;

    const account = await AccountService.updateAccount(id, updates);

    res.json({
      success: true,
      message: 'Account updated successfully',
      data: account,
    });
  } catch (error) {
    logger.error('Update account error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update account',
    });
  }
};

// 删除账号
const deleteAccount = async (req, res) => {
  try {
    const { id } = req.params;

    await AccountService.deleteAccount(id);

    res.json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    logger.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete account',
    });
  }
};

// 获取账号详情
const getAccount = async (req, res) => {
  try {
    const { id } = req.params;

    const account = await AccountService.getAccountById(id);

    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'Account not found',
      });
    }

    res.json({
      success: true,
      data: account,
    });
  } catch (error) {
    logger.error('Get account error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get account',
    });
  }
};

// 获取可用账号
const getAvailableAccount = async (req, res) => {
  try {
    const account = await AccountService.getAvailableAccount();

    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'No available accounts',
      });
    }

    res.json({
      success: true,
      data: account,
    });
  } catch (error) {
    logger.error('Get available account error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get available account',
    });
  }
};

// 获取账号统计
const getAccountStats = async (req, res) => {
  try {
    const stats = await AccountService.getAccountStats();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Get account stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get account stats',
    });
  }
};

// 账号健康检查
const checkAccountHealth = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await AccountService.checkAccountHealth(id);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Check account health error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check account health',
    });
  }
};

module.exports = {
  getAccounts,
  importAccounts,
  updateAccount,
  deleteAccount,
  getAccount,
  getAvailableAccount,
  getAccountStats,
  checkAccountHealth,
};