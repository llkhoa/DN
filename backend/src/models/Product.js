const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const generateSku = () => {
  const timePart = Date.now().toString(36).toUpperCase();
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SVN-${timePart}-${randPart}`;
};

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  slug: {
    type: DataTypes.STRING(280),
    unique: true,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT('long'),
    allowNull: true,
  },
  price: {
    type: DataTypes.DECIMAL(15, 0),
    allowNull: false,
  },
  salePrice: {
    type: DataTypes.DECIMAL(15, 0),
    allowNull: true,
  },
  stock: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  sku: {
    type: DataTypes.STRING(100),
    unique: true,
    allowNull: true,
  },
  images: {
    type: DataTypes.TEXT('long'),
    defaultValue: '[]',
    get() {
      const raw = this.getDataValue('images');
      if (!raw) return [];
      if (Array.isArray(raw)) return raw;
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        // raw là string URL thuần, wrap vào array
        return [raw];
      }
    },
    set(val) {
      this.setDataValue('images', Array.isArray(val) ? JSON.stringify(val) : val);
    },
  },
  attributes: {
    type: DataTypes.TEXT('long'),
    defaultValue: '{}',
    get() {
      const raw = this.getDataValue('attributes');
      if (!raw) return {};
      if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
      try { return JSON.parse(raw); } catch { return {}; }
    },
    set(val) {
      this.setDataValue('attributes', typeof val === 'object' ? JSON.stringify(val) : val);
    },
  },
  status: {
    type: DataTypes.ENUM('draft', 'pending', 'approved', 'rejected', 'inactive'),
    defaultValue: 'pending',
  },
  soldCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  viewCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  avgRating: {
    type: DataTypes.DECIMAL(2, 1),
    defaultValue: 0,
  },
  reviewCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  categoryId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  sellerId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
}, {
  timestamps: true,
  hooks: {
    beforeValidate: (product) => {
      if (!product.sku || !String(product.sku).trim()) {
        product.sku = generateSku();
      } else {
        product.sku = String(product.sku).trim().toUpperCase();
      }
    },
  },
});

Product.generateSku = generateSku;
module.exports = Product;
