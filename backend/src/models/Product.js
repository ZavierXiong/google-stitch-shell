const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [3, 100],
    },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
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
    validate: {
      min: 1,
    },
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0,
    },
  },
  features: {
    type: DataTypes.JSONB,
    allowNull: true,
    defaultValue: [],
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  stripe_price_id: {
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
  tableName: 'products',
  timestamps: true,
  updatedAt: 'updated_at',
});

// 钩子
Product.beforeUpdate((product) => {
  product.updated_at = new Date();
});

// 实例方法
Product.prototype.isActive = function() {
  return this.is_active;
};

// 静态方法
Product.findByPlanType = function(planType) {
  return this.findAll({
    where: {
      plan_type: planType,
      is_active: true,
    },
    order: [['price', 'ASC']],
  });
};

Product.findBasic = function() {
  return this.findOne({
    where: {
      plan_type: 'basic',
      is_active: true,
    },
  });
};

Product.findPro = function() {
  return this.findOne({
    where: {
      plan_type: 'pro',
      is_active: true,
    },
  });
};

Product.findPremium = function() {
  return this.findOne({
    where: {
      plan_type: 'premium',
      is_active: true,
    },
  });
};

module.exports = Product;