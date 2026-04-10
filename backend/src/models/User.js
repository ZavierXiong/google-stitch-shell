const { DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');
const { sequelize } = require('../config/database');
const logger = require('../utils/logger');

const User = sequelize.define('User', {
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
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      len: [3, 100],
    },
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  last_login: {
    type: DataTypes.DATE,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'users',
  timestamps: true,
  updatedAt: 'updated_at',
});

// 密码哈希钩子
User.beforeCreate(async (user) => {
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
  user.password_hash = await bcrypt.hash(user.password_hash, saltRounds);
});

User.beforeUpdate(async (user) => {
  if (user.changed('password_hash')) {
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    user.password_hash = await bcrypt.hash(user.password_hash, saltRounds);
  }
});

// 实例方法
User.prototype.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password_hash);
};

// 静态方法
User.findByEmail = function(email) {
  return this.findOne({ where: { email } });
};

User.findByUsername = function(username) {
  return this.findOne({ where: { username } });
};

// 更新最后登录时间
User.prototype.updateLastLogin = async function() {
  this.last_login = new Date();
  await this.save();
};

module.exports = User;