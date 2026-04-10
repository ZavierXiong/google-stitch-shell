const puppeteer = require('puppeteer');
const { Account, UserAccount, UsageRecord } = require('../models');
const accountAllocationService = require('./AccountAllocationService');
const logger = require('../utils/logger');

class StitchProxy {
  constructor() {
    this.browser = null;
    this.accounts = new Map();
    this.sessions = new Map();
    this.maxSessions = 50;
    this.sessionTimeout = 30 * 60 * 1000; // 30分钟
  }

  // 初始化浏览器
  async initialize() {
    try {
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
        defaultViewport: null,
      });
      logger.info('Puppeteer browser initialized');
    } catch (error) {
      logger.error('Failed to initialize browser:', error);
      throw error;
    }
  }

  // 获取会话
  async getSession(userId, sessionId) {
    try {
      if (this.sessions.has(sessionId)) {
        const session = this.sessions.get(sessionId);
        if (session.isActive && Date.now() - session.lastActivity < this.sessionTimeout) {
          session.lastActivity = Date.now();
          return session;
        } else {
          await this.closeSession(sessionId);
          throw new Error('Session expired');
        }
      }

      // 分配新账号
      const allocation = await accountAllocationService.allocateAccount(userId);
      const account = await Account.findByPk(allocation.accountId);

      if (!account) {
        throw new Error('Account not found');
      }

      // 创建浏览器页面
      const page = await this.browser.newPage();

      // 设置账号凭证
      if (account.cookie) {
        await page.setCookie({
          name: 'session',
          value: account.cookie,
          domain: '.withgoogle.com',
          path: '/',
          secure: true,
          httpOnly: true,
        });
      }

      // 设置用户代理
      if (account.user_agent) {
        await page.setUserAgent(account.user_agent);
      } else {
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
      }

      // 创建会话
      const session = {
        id: sessionId,
        userId,
        accountId: account.id,
        email: account.email,
        page,
        isActive: true,
        lastActivity: Date.now(),
        createdAt: Date.now(),
      };

      this.sessions.set(sessionId, session);

      // 记录使用开始
      await UsageRecord.create({
        user_id: userId,
        account_id: account.id,
        session_id: sessionId,
        used_at: new Date(),
        duration: 0,
        status: 'active',
      });

      logger.info(`Session created: ${sessionId} for user ${userId} with account ${account.email}`);

      return session;
    } catch (error) {
      logger.error('Failed to get session:', error);
      throw error;
    }
  }

  // 关闭会话
  async closeSession(sessionId) {
    try {
      const session = this.sessions.get(sessionId);
      if (session) {
        if (session.page) {
          await session.page.close();
        }

        // 更新账号状态
        const account = await Account.findByPk(session.accountId);
        if (account) {
          await account.update({
            status: 'active',
          });
        }

        // 记录使用结束
        const usageRecord = await UsageRecord.findOne({
          where: {
            user_id: session.userId,
            account_id: session.accountId,
            session_id: sessionId,
            status: 'active',
          },
        });

        if (usageRecord) {
          const duration = Math.floor((Date.now() - session.lastActivity) / 1000);
          await usageRecord.update({
            duration,
            status: 'success',
          });
        }

        this.sessions.delete(sessionId);
        logger.info(`Session closed: ${sessionId}`);
      }
    } catch (error) {
      logger.error('Failed to close session:', error);
    }
  }

  // 代理请求
  async proxyRequest(userId, sessionId, path, method = 'GET', data = null, options = {}) {
    try {
      const session = await this.getSession(userId, sessionId);
      const page = session.page;

      // 设置请求超时
      const timeout = options.timeout || 30000;

      // 执行请求
      const response = await page.evaluate(async (path, method, data, timeout) => {
        const url = `https://stitch.withgoogle.com${path}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        try {
          const options = {
            method,
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json, text/plain, */*',
              'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
          };

          if (data && method !== 'GET') {
            options.body = JSON.stringify(data);
          }

          const response = await fetch(url, options);
          clearTimeout(timeoutId);

          return {
            status: response.status,
            statusText: response.statusText,
            data: await response.text(),
            headers: {
              'content-type': response.headers.get('content-type'),
              'content-length': response.headers.get('content-length'),
            },
          };
        } catch (error) {
          clearTimeout(timeoutId);
          throw error;
        }
      }, path, method, data, timeout);

      // 更新会话活动时间
      session.lastActivity = Date.now();
      this.sessions.set(sessionId, session);

      // 检查响应状态
      if (response.status >= 400) {
        logger.warn(`Proxy request failed: ${response.status} ${path}`);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      logger.info(`Proxy request successful: ${method} ${path} for user ${userId}`);

      return response;
    } catch (error) {
      logger.error(`Proxy request failed: ${path}`, error);

      // 标记使用记录为失败
      const usageRecord = await UsageRecord.findOne({
        where: {
          user_id: userId,
          session_id: sessionId,
          status: 'active',
        },
      });

      if (usageRecord) {
        await usageRecord.update({
          status: 'failed',
        });
      }

      throw error;
    }
  }

  // 检查用户余额
  async checkUserCredits(userId) {
    try {
      // 这里应该从数据库查询用户的剩余次数
      // 简化实现：固定返回一个值
      return { hasCredits: true, remaining: 50 };
    } catch (error) {
      logger.error('Failed to check user credits:', error);
      throw error;
    }
  }

  // 扣减用户次数
  async deductUserCredits(userId, amount = 1) {
    try {
      // 这里应该从数据库扣减用户的次数
      // 简化实现：记录日志
      logger.info(`Deducted ${amount} credits from user ${userId}`);
    } catch (error) {
      logger.error('Failed to deduct user credits:', error);
      throw error;
    }
  }

  // 检查并发限制
  async checkConcurrencyLimit(userId) {
    const userSessions = Array.from(this.sessions.values())
      .filter(s => s.userId === userId && s.isActive)
      .length;

    return userSessions < this.maxSessions;
  }

  // 获取使用统计
  async getUsageStats(userId, options = {}) {
    try {
      const { startDate, endDate } = options;
      const where = {
        user_id: userId,
        ...(startDate && { used_at: { $gte: startDate } }),
        ...(endDate && { used_at: { $lte: endDate } }),
      };

      const stats = await UsageRecord.findAndCountAll({
        where,
        order: [['used_at', 'DESC']],
      });

      return {
        totalUsage: stats.count,
        successfulUsage: stats.rows.filter(r => r.status === 'success').length,
        failedUsage: stats.rows.filter(r => r.status === 'failed').length,
        averageDuration: stats.rows.reduce((sum, r) => sum + (r.duration || 0), 0) / stats.count || 0,
      };
    } catch (error) {
      logger.error('Failed to get usage stats:', error);
      throw error;
    }
  }

  // 清理会话
  async cleanupSessions() {
    try {
      const now = Date.now();
      const expiredSessions = Array.from(this.sessions.entries())
        .filter(([_, session]) => now - session.lastActivity > this.sessionTimeout);

      for (const [sessionId, session] of expiredSessions) {
        await this.closeSession(sessionId);
      }

      if (expiredSessions.length > 0) {
        logger.info(`Cleaned up ${expiredSessions.length} expired sessions`);
      }

      return expiredSessions.length;
    } catch (error) {
      logger.error('Failed to cleanup sessions:', error);
      throw error;
    }
  }

  // 健康检查
  async healthCheck() {
    try {
      const stats = {
        totalSessions: this.sessions.size,
        activeAccounts: new Set(this.sessions.values().map(s => s.accountId)).size,
        browserConnected: this.browser !== null,
        memoryUsage: process.memoryUsage(),
        uptime: process.uptime(),
      };

      return {
        status: 'healthy',
        stats,
        timestamp: new Date(),
      };
    } catch (error) {
      logger.error('Health check failed:', error);
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date(),
      };
    }
  }

  // 关闭代理
  async shutdown() {
    try {
      // 关闭所有会话
      const sessionIds = Array.from(this.sessions.keys());
      for (const sessionId of sessionIds) {
        await this.closeSession(sessionId);
      }

      // 关闭浏览器
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }

      logger.info('Stitch proxy shutdown completed');
    } catch (error) {
      logger.error('Failed to shutdown proxy:', error);
      throw error;
    }
  }
}

// 创建全局实例
const stitchProxy = new StitchProxy();

// 定期清理过期会话
setInterval(async () => {
  try {
    await stitchProxy.cleanupSessions();
  } catch (error) {
    logger.error('Automatic session cleanup failed:', error);
  }
}, 5 * 60 * 1000); // 每5分钟清理一次

module.exports = stitchProxy;