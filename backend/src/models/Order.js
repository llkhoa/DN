const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  orderCode: {
    type: DataTypes.STRING(20),
    unique: true,
    allowNull: false,
  },
  customerId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'),
    defaultValue: 'pending',
  },
  totalAmount: {
    type: DataTypes.DECIMAL(15, 0),
    allowNull: false,
  },
  discountAmount: {
    type: DataTypes.DECIMAL(15, 0),
    defaultValue: 0,
  },
  shippingFee: {
    type: DataTypes.DECIMAL(10, 0),
    defaultValue: 0,
  },
  finalAmount: {
    type: DataTypes.DECIMAL(15, 0),
    allowNull: false,
  },
  shippingAddress: {
    type: DataTypes.JSON, // { name, phone, address, ward, district, province }
    allowNull: false,
  },
  paymentMethod: {
    type: DataTypes.ENUM('cod', 'vnpay', 'momo', 'bank_transfer'),
    allowNull: false,
  },
  paymentStatus: {
    type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
    defaultValue: 'pending',
  },
  note: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  promotionCode: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  stockReserved: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, { timestamps: true });

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  orderId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  productId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  productName: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  productImage: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  price: {
    type: DataTypes.DECIMAL(15, 0),
    allowNull: false,
  },
  sellerId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
}, { timestamps: true });

Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });

module.exports = { Order, OrderItem };
