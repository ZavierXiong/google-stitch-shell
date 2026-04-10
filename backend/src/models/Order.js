const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');
const Product = require('./Product');

const Order = sequelize.define('Order', {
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
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: Product,
      key: 'id',
    },
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  stripe_payment_intent_id: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'pending',
    validate: {
      isIn: [['pending', 'paid', 'failed', 'refunded', 'cancelled']],
    },
  },
  transaction_id: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  payment_method: {
    type: DataTypes.STRING,
    allowNull: true,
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
  tableName: 'orders',
  timestamps: true,
  updatedAt: 'updated_at',
});

// 关联
Order.belongsTo(User, { foreignKey: 'user_id' });
Order.belongsTo(Product, { foreignKey: 'product_id' });
User.hasMany(Order, { foreignKey: 'user_id' });
Product.hasMany(Order, { foreignKey: 'product_id' });

// 钩子
Order.beforeUpdate((order) => {
  order.updated_at = new Date();
});

// 实例方法
Order.prototype.isPaid = function() {
  return this.status === 'paid';
};

Order.prototype.isPending = function() {
  return this.status === 'pending';
};

Order.prototype.isFailed = function() {
  return this.status === 'failed';
};

// 静态方法
Order.findByUser = function(userId) {
  return this.findAll({
    where: { user_id: userId },
    include: [
      {
        model: Product,
        attributes: ['name', 'plan_type', 'credits'],
      },
    ],
    order: [['created_at', 'DESC']],
  });
};

Order.findByStatus = function(status) {
  return this.findAll({
    where: { status },
    include: [
      {
        model: User,
        attributes: ['username', 'email'],
      },
    ],
    order: [['created_at', 'DESC']],
  });
};

Order.findByPaymentIntent = function(paymentIntentId) {
  return this.findOne({
    where: { stripe_payment_intent_id: paymentIntentId },
    include: [
      {
        model: User,
        attributes: ['username', 'email'],
      },
      {
        model: Product,
        attributes: ['name', 'plan_type', 'credits'],
      },
    ],
  });
};

module.exports = Order;