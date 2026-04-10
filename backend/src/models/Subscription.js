const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Subscription = sequelize.define('Subscription', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: User,
      key: 'id',
    },
  },
  plan_type: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      isIn: [['basic', 'pro', 'premium']],
    },
  },
  credits: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  purchased_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  expires_at: {
    type: DataTypes.DATE,
    defaultValue: null,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  stripe_subscription_id: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  cancel_at_period_end: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  metadata: {
    type: DataTypes.JSONB,
    allowNull: true,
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
  tableName: 'subscriptions',
  timestamps: true,
  updatedAt: 'updated_at',
});

// 关联
Subscription.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(Subscription, { foreignKey: 'user_id' });

// 钩子
Subscription.beforeUpdate((subscription) => {
  subscription.updated_at = new Date();
});

// 实例方法
Subscription.prototype.isActive = function() {
  return this.is_active && (!this.expires_at || new Date(this.expires_at) > new Date());
};

Subscription.prototype.isExpired = function() {
  return this.expires_at && new Date(this.expires_at) < new Date();
};

Subscription.prototype.isValid = function() {
  return this.isActive() && !this.cancel_at_period_end;
};

Subscription.prototype.addCredits = function(amount) {
  this.credits += amount;
  return this.save();
};

Subscription.prototype.consumeCredits = function(amount) {
  if (this.credits >= amount) {
    this.credits -= amount;
    return this.save();
  }
  return false;
};

// 静态方法
Subscription.findByUser = function(userId) {
  return this.findAll({
    where: { user_id: userId },
    order: [['created_at', 'DESC']],
  });
};

Subscription.getActiveByUser = function(userId) {
  return this.findOne({
    where: {
      user_id: userId,
      is_active: true,
    },
    order: [['created_at', 'DESC']],
  });
};

Subscription.createSubscription = function(userId, planType, credits, price, options = {}) {
  return this.create({
    user_id: userId,
    plan_type: planType,
    credits: credits,
    price: price,
    purchased_at: new Date(),
    ...options,
  });
};

module.exports = Subscription;