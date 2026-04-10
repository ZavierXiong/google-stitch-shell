const { Account, User, UsageRecord } = require('../models');
const logger = require('../utils/logger');

class AccountAllocationService {
  constructor() {
    this.activeSessions = new Map(); // 存储活跃会话
    this.accountTimeout = parseInt(process.env.ACCOUNT_TIMEOUT) || 30 * 60 * 1000; // 30分钟
    this.maxConcurrentSessions = parseInt(process.env.MAX_CONCURRENT_SESSIONS) || 5;
  }

  // 分配账号给用户
  async allocateAccount(userId) {
    try {
      // 检查并发限制
      const userSessionCount = this.getUserSessionCount(userId);
      if (userSessionCount >= this.maxConcurrentSessions) {
        throw new Error(`Maximum concurrent sessions (${this.maxConcurrentSessions}) reached`);
      }

      // 获取用户的专属账号（如果有）
      let account = await this.getUserDedicatedAccount(userId);

      // 如果没有专属账号，使用共享账号池
      if (!account) {
        account = await this.getSharedAccount(userId);
      }

      if (!account) {
        throw new Error('No available accounts');
      }

      // 创建会话
      const sessionId = this.generateSessionId();
      const session = {
        id: sessionId,
        userId,
        accountId: account.id,
        email: account.email,
        startedAt: new Date(),
        lastActivity: new Date(),
        isActive: true,
      };

      this.activeSessions.set(sessionId, session);

      // 更新账号状态
      await account.update({
        status: 'busy',
        last_used: new Date(),
      });

      logger.info(`Account allocated: ${account.email} to user ${userId}`);

      return {
        sessionId,
        account: {
          id: account.id,
          email: account.email,
          status: account.status,
        },
      };
    } catch (error) {
      logger.error('Account allocation error:', error);
      throw error;
    }
  }

  // 释放账号
  async releaseAccount(sessionId) {
    try {
      const session = this.activeSessions.get(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      const account = await Account.findByPk(session.accountId);
      if (account) {
        await account.update({
          status: 'active',
        });
      }

      // 记录使用记录
      await this.recordUsage(session);

      this.activeSessions.delete(sessionId);

      logger.info(`Account released: ${account?.email} from session ${sessionId}`);
    } catch (error) {
      logger.error('Account release error:', error);
      throw error;
    }
  }

  // 获取用户的专属账号
  async getUserDedicatedAccount(userId) {
    try {
      const user = await User.findByPk(userId, {
        include: [{
          model: Account,
          where: { status: 'active' },
          limit: 1,
          order: [['last_used', 'ASC']],
        }],
      });

      if (user && user.Accounts.length > 0) {
        return user.Accounts[0];
      }

      return null;
    } catch (error) {
      logger.error('Get user dedicated account error:', error);
      throw error;
    }
  }

  // 从共享账号池获取账号
  async getSharedAccount(userId) {
    try {
      // 获取所有可用账号
      const accounts = await Account.findAll({
        where: { status: 'active' },
        order: [['last_used', 'ASC']],
      });

      if (accounts.length === 0) {
        return null;
      }

      // 选择负载最小的账号
      const selectedAccount = this.selectLeastLoadedAccount(accounts);

      return selectedAccount;
    } catch (error) {
      logger.error('Get shared account error:', error);
      throw error;
    }
  }

  // 选择负载最小的账号
  selectLeastLoadedAccount(accounts) {
    // 简单的实现：选择最近使用过的账号
    // 更复杂的实现可以考虑并发数、成功率等因素
    return accounts[0];
  }

  // 获取用户的会话数
  getUserSessionCount(userId) {
    let count = 0;
    for (const session of this.activeSessions.values()) {
      if (session.userId === userId) {
        count++;
      }
    }
    return count;
  }

  // 生成会话ID
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 记录使用记录
  async recordUsage(session) {
    try {
      const usageRecord = await UsageRecord.create({
        user_id: session.userId,
        account_id: session.accountId,
        session_id: session.id,
        used_at: session.startedAt,
        duration: Math.floor((new Date() - session.startedAt) / 1000),
        status: 'success',
      });

      return usageRecord;
    } catch (error) {
      logger.error('Record usage error:', error);
      throw error;
    }
  }

  // 清理过期会话
  async cleanupExpiredSessions() {
    try {
      const now = new Date();
      const expiredSessions = [];

      for (const [sessionId, session] of this.activeSessions.entries()) {
        const timeSinceLastActivity = now - session.lastActivity;

        if (timeSinceLastActivity > this.accountTimeout) {
          expiredSessions.push(sessionId);
        }
      }

      // 释放过期会话
      for (const sessionId of expiredSessions) {
        try {
          await this.releaseAccount(sessionId);
        } catch (error) {
          logger.error(`Failed to release expired session ${sessionId}:`, error);
        }
      }

      if (expiredSessions.length > 0) {
        logger.info(`Cleaned up ${expiredSessions.length} expired sessions`);
      }

      return expiredSessions.length;
    } catch (error) {
      logger.error('Cleanup expired sessions error:', error);
      throw error;
    }
  }

  // 获取账号池状态
  getPoolStatus() {
    const totalAccounts = this.activeSessions.size;
    const activeUsers = new Set();

    for (const session of this.activeSessions.values()) {
      activeUsers.add(session.userId);
    }

    return {
      totalSessions: totalAccounts,
      activeUsers: activeUsers.size,
      maxConcurrentSessions: this.maxConcurrentSessions,
      accountTimeout: this.accountTimeout,
    };
  }

  // 检查账号健康状态
  async checkAccountHealth(accountId) {
    try {
      const account = await Account.findByPk(accountId);
      if (!account) {
        throw new Error('Account not found');
      }

      // 模拟健康检查
      // 实际应用中应该检查账号是否能正常登录，cookie是否有效等
      const isHealthy = Math.random() > 0.1; // 90% 成功率

      await account.update({
        status: isHealthy ? 'active' : 'disabled',
        updated_at: new Date(),
      });

      return {
        accountId: account.id,
        email: account.email,
        isHealthy,
        checkedAt: new Date(),
      };
    } catch (error) {
      logger.error('Check account health error:', error);
      throw error;
    }
  }

  // 获取账号使用统计
  async getUsageStats() {
    try {
      const stats = await UsageRecord.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count'],
        ],
        group: ['status'],
      });

      const today = new Date();
      const startOfDay = new Date(today.setHours(0, 0, 0, 0));

      const todayUsage = await UsageRecord.count({
        where: {
          used_at: {
            [require('sequelize').Op.gte]: startOfDay,
          },
        },
      });

      return {
        byStatus: stats.reduce((acc, stat) => {
          acc[stat.status] = parseInt(stat.get('count'));
          return acc;
        }, {}),
        todayUsage,
      };
    } catch (error) {
      logger.error('Get usage stats error:', error);
      throw error;
    }
  }
}

// 创建全局实例
const accountAllocationService = new AccountAllocationService();

// 定期清理过期会话
setInterval(async () => {
  try {
    await accountAllocationService.cleanupExpiredSessions();
  } catch (error) {
    logger.error('Automatic cleanup failed:', error);
  }
}, 5 * 60 * 1000); // 每5分钟清理一次

module.exports = accountAllocationService;