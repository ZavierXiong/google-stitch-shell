const stitchProxy = require('./StitchProxy');
const { UsageRecord, Subscription, User } = require('../models');
const logger = require('../utils/logger');

class UsageService {
  constructor() {
    this.activeSessions = new Map();
  }

  // 开始使用
  async startUsage(userId) {
    try {
      // 检查用户余额
      const credits = await this.checkUserCredits(userId);
      if (!credits.hasCredits) {
        throw new Error('Insufficient credits');
      }

      // 检查并发限制
      if (!await stitchProxy.checkConcurrencyLimit(userId)) {
        throw new Error('Maximum concurrent sessions reached');
      }

      // 生成会话ID
      const sessionId = this.generateSessionId();

      // 创建使用记录
      const usageRecord = await UsageRecord.create({
        user_id: userId,
        session_id: sessionId,
        used_at: new Date(),
        duration: 0,
        status: 'active',
      });

      // 保存活跃会话
      this.activeSessions.set(sessionId, {
        userId,
        recordId: usageRecord.id,
        startTime: new Date(),
      });

      logger.info(`Usage started: ${sessionId} for user ${userId}`);

      return {
        sessionId,
        success: true,
        message: 'Session started successfully',
      };
    } catch (error) {
      logger.error('Failed to start usage:', error);
      throw error;
    }
  }

  // 停止使用
  async stopUsage(sessionId) {
    try {
      const session = this.activeSessions.get(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      // 计算使用时长
      const duration = Math.floor((Date.now() - session.startTime) / 1000);

      // 更新使用记录
      await UsageRecord.update(
        {
          duration,
          status: 'success',
        },
        {
          where: { id: session.recordId },
        }
      );

      // 扣减用户次数
      await this.deductUserCredits(session.userId, 1);

      // 从活跃会话中移除
      this.activeSessions.delete(sessionId);

      logger.info(`Usage stopped: ${sessionId} for user ${session.userId}`);

      return {
        success: true,
        message: 'Session stopped successfully',
        duration,
      };
    } catch (error) {
      logger.error('Failed to stop usage:', error);

      // 标记使用记录为失败
      const session = this.activeSessions.get(sessionId);
      if (session) {
        await UsageRecord.update(
          {
            status: 'failed',
          },
          {
            where: { id: session.recordId },
          }
        );
        this.activeSessions.delete(sessionId);
      }

      throw error;
    }
  }

  // 代理请求
  async proxyRequest(userId, sessionId, path, method = 'GET', data = null, options = {}) {
    try {
      // 检查会话是否存在
      const session = this.activeSessions.get(sessionId);
      if (!session || session.userId !== userId) {
        throw new Error('Invalid session');
      }

      // 使用代理服务执行请求
      const response = await stitchProxy.proxyRequest(userId, sessionId, path, method, data, options);

      return response;
    } catch (error) {
      logger.error(`Proxy request failed: ${path}`, error);
      throw error;
    }
  }

  // 获取使用统计
  async getUsageStats(userId, options = {}) {
    try {
      const { startDate, endDate, limit = 100, offset = 0 } = options;

      // 获取使用记录
      const where = {
        user_id: userId,
        ...(startDate && { used_at: { $gte: startDate } }),
        ...(endDate && { used_at: { $lte: endDate } }),
      };

      const { count, rows: records } = await UsageRecord.findAndCountAll({
        where,
        order: [['used_at', 'DESC']],
        limit,
        offset,
      });

      // 计算统计数据
      const stats = {
        totalUsage: count,
        successfulUsage: records.filter(r => r.status === 'success').length,
        failedUsage: records.filter(r => r.status === 'failed').length,
        totalDuration: records.reduce((sum, r) => sum + (r.duration || 0), 0),
        averageDuration: records.length > 0 ? records.reduce((sum, r) => sum + (r.duration || 0), 0) / records.length : 0,
        monthlyUsage: await this.getMonthlyUsage(userId),
      };

      return {
        stats,
        records,
        pagination: {
          total: count,
          limit,
          offset,
        },
      };
    } catch (error) {
      logger.error('Failed to get usage stats:', error);
      throw error;
    }
  }

  // 获取月度使用情况
  async getMonthlyUsage(userId) {
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const usage = await UsageRecord.findAll({
        where: {
          user_id: userId,
          used_at: {
            $gte: startOfMonth,
          },
        },
      });

      return {
        total: usage.length,
        successful: usage.filter(u => u.status === 'success').length,
        failed: usage.filter(u => u.status === 'failed').length,
        totalDuration: usage.reduce((sum, u) => sum + (u.duration || 0), 0),
      };
    } catch (error) {
      logger.error('Failed to get monthly usage:', error);
      throw error;
    }
  }

  // 检查用户余额
  async checkUserCredits(userId) {
    try {
      const subscription = await Subscription.getActiveByUser(userId);
      if (!subscription) {
        return { hasCredits: false, remaining: 0 };
      }

      return {
        hasCredits: subscription.credits > 0,
        remaining: subscription.credits,
        subscriptionId: subscription.id,
      };
    } catch (error) {
      logger.error('Failed to check user credits:', error);
      throw error;
    }
  }

  // 扣减用户次数
  async deductUserCredits(userId, amount = 1) {
    try {
      const subscription = await Subscription.getActiveByUser(userId);
      if (!subscription) {
        throw new Error('No active subscription found');
      }

      if (subscription.credits < amount) {
        throw new Error('Insufficient credits');
      }

      await subscription.consumeCredits(amount);

      logger.info(`Deducted ${amount} credits from user ${userId}`);
    } catch (error) {
      logger.error('Failed to deduct user credits:', error);
      throw error;
    }
  }

  // 生成会话ID
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 获取活跃会话列表
  getActiveSessions(userId) {
    return Array.from(this.activeSessions.entries())
      .filter(([_, session]) => session.userId === userId)
      .map(([sessionId, session]) => ({
        sessionId,
        startTime: session.startTime,
        duration: Math.floor((Date.now() - session.startTime) / 1000),
      }));
  }

  // 清理过期会话
  async cleanupExpiredSessions() {
    try {
      const now = Date.now();
      const expiredSessions = [];

      for (const [sessionId, session] of this.activeSessions.entries()) {
        if (now - session.startTime > 30 * 60 * 1000) { // 30分钟超时
          expiredSessions.push(sessionId);
        }
      }

      // 清理过期会话
      for (const sessionId of expiredSessions) {
        try {
          await this.stopUsage(sessionId);
          logger.info(`Cleaned up expired session: ${sessionId}`);
        } catch (error) {
          logger.error(`Failed to cleanup expired session ${sessionId}:`, error);
        }
      }

      return expiredSessions.length;
    } catch (error) {
      logger.error('Failed to cleanup expired sessions:', error);
      throw error;
    }
  }
}

// 创建全局实例
const usageService = new UsageService();

// 定期清理过期会话
setInterval(async () => {
  try {
    await usageService.cleanupExpiredSessions();
  } catch (error) {
    logger.error('Automatic session cleanup failed:', error);
  }
}, 5 * 60 * 1000); // 每5分钟清理一次

module.exports = usageService;