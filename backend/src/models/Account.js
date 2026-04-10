const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Account = sequelize.define('Account', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  password_hash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  cookie: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  user_agent: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'active',
    validate: {
      isIn: [['active', 'busy', 'disabled', 'maintenance']],
    },
  },
  last_used: {
    type: DataTypes.DATE,
    defaultValue: null,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'accounts',
  timestamps: true,
  updatedAt: 'updated_at',
});

// 关联
Account.belongsToMany(User, {
  through: 'user_accounts',
  foreignKey: 'account_id',
  otherKey: 'user_id',
});

User.belongsToMany(Account, {
  through: 'user_accounts',
  foreignKey: 'user_id',
  otherKey: 'account_id',
});

// 实例方法
Account.prototype.isAvailable = function() {
  return this.status === 'active' && !this.isInUse();
};

Account.prototype.isInUse = function() {
  // 检查是否有活跃的会话
  // 这里可以添加检查活跃会话的逻辑
  return false;
};

// 静态方法
Account.findAvailableAccount = async function() {
  return this.findOne({
    where: {
      status: 'active',
    },
    order: [['last_used', 'ASC']],
  });
};

Account.findAccountByUser = async function(userId) {
  const user = await User.findByPk(userId);
  if (!user) return null;

  return await user.getAccounts({
    where: { status: 'active' },
    limit: 1,
    order: [['last_used', 'ASC']],
  });
};

// 钩子
Account.beforeUpdate((account) => {
  account.updated_at = new Date();
});

module.exports = Account;