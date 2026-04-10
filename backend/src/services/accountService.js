const { Account } = require('../models/Account');
const { User } = require('../models/User');
const logger = require('../utils/logger');

class AccountService {
  // 导入账号
  static async importAccounts(accounts, userId) {
    try {
      const results = {
        total: accounts.length,
        success: 0,
        failed: 0,
        errors: [],
      };

      for (const accountData of accounts) {
        try {
          // 验证账号格式
          if (!accountData.email || !accountData.password) {
            throw new Error('Email and password are required');
          }

          // 检查账号是否已存在
          const existingAccount = await Account.findOne({
            where: { email: accountData.email },
          });

          if (existingAccount) {
            // 更新现有账号
            await existingAccount.update({
              password_hash: accountData.password,
              status: 'active',
              updated_at: new Date(),
            });
            results.success++;
            logger.info(`Updated account: ${accountData.email}`);
          } else {
            // 创建新账号
            const account = await Account.create({
              email: accountData.email,
              password_hash: accountData.password,
              user_agent: accountData.user_agent || null,
              status: 'active',
            });

            // 关联到用户
            const user = await User.findByPk(userId);
            if (user) {
              await user.addAccount(account);
            }

            results.success++;
            logger.info(`Imported account: ${accountData.email}`);
          }
        } catch (error) {
          results.failed++;
          results.errors.push({
            email: accountData.email,
            error: error.message,
          });
          logger.error(`Failed to import account ${accountData.email}:`, error);
        }
      }

      return results;
    } catch (error) {
      logger.error('Account import error:', error);
      throw error;
    }
  }

  // 获取账号列表
  static async getAccounts(options = {}) {
    try {
      const {
        page = 1,
        limit = 10,
        status = null,
        search = null,
        userId = null,
      } = options;

      const offset = (page - 1) * limit;
      const where = {};

      // 状态筛选
      if (status) {
        where.status = status;
      }

      // 搜索筛选
      if (search) {
        where[Sequelize.Op.or] = [
          { email: { [Sequelize.Op.iLike]: `%${search}%` } },
        ];
      }

      // 用户关联筛选
      if (userId) {
        where['$user.id$'] = userId;
      }

      const { count, rows: accounts } = await Account.findAndCountAll({
        where,
        include: userId ? [{
          model: User,
          where: { id: userId },
          required: false,
        }] : [],
        offset,
        limit,
        order: [['created_at', 'DESC']],
      });

      return {
        accounts,
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      };
    } catch (error) {
      logger.error('Get accounts error:', error);
      throw error;
    }
  }

  // 更新账号
  static async updateAccount(accountId, updates) {
    try {
      const account = await Account.findByPk(accountId);
      if (!account) {
        throw new Error('Account not found');
      }

      await account.update(updates);
      logger.info(`Updated account: ${account.email}`);
      return account;
    } catch (error) {
      logger.error('Update account error:', error);
      throw error;
    }
  }

  // 删除账号
  static async deleteAccount(accountId) {
    try {
      const account = await Account.findByPk(accountId);
      if (!account) {
        throw new Error('Account not found');
      }

      // 删除用户关联
      await account.setUser(null);

      await account.destroy();
      logger.info(`Deleted account: ${account.email}`);
      return true;
    } catch (error) {
      logger.error('Delete account error:', error);
      throw error;
    }
  }

  // 获取可用账号
  static async getAvailableAccount() {
    try {
      const account = await Account.findAvailableAccount();
      if (account) {
        // 更新最后使用时间
        await account.update({ last_used: new Date() });
        logger.info(`Got available account: ${account.email}`);
      }
      return account;
    } catch (error) {
      logger.error('Get available account error:', error);
      throw error;
    }
  }

  // 获取账号统计
  static async getAccountStats() {
    try {
      const stats = await Account.findAll({
        attributes: [
          'status',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count'],
        ],
        group: ['status'],
      });

      const total = await Account.count();
      const recentActive = await Account.count({
        where: {
          status: 'active',
          last_used: {
            [Sequelize.Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24小时内
          },
        },
      });

      return {
        total,
        byStatus: stats.reduce((acc, stat) => {
          acc[stat.status] = parseInt(stat.get('count'));
          return acc;
        }, {}),
        recentActive,
      };
    } catch (error) {
      logger.error('Get account stats error:', error);
      throw error;
    }
  }

  // 账号健康检查
  static async checkAccountHealth(accountId) {
    try {
      const account = await Account.findByPk(accountId);
      if (!account) {
        throw new Error('Account not found');
      }

      // 这里可以添加实际的账号健康检查逻辑
      // 例如检查账号是否还能登录，cookie是否有效等

      // 模拟健康检查
      const isHealthy = Math.random() > 0.1; // 90% 成功率

      await account.update({
        status: isHealthy ? 'active' : 'disabled',
        updated_at: new Date(),
      });

      return {
        accountId: account.id,
        email: account.email,
        status: account.status,
        isHealthy,
        checkedAt: new Date(),
      };
    } catch (error) {
      logger.error('Check account health error:', error);
      throw error;
    }
  }
}

module.exports = AccountService;