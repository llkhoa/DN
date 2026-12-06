/**
 * associations.js
 * Khai báo TẤT CẢ Sequelize associations tại một nơi.
 * File này phải được require() SAU KHI tất cả models đã được load,
 * và TRƯỚC KHI server bắt đầu lắng nghe request.
 */

const User        = require('./User');
const Product     = require('./Product');
const Category    = require('./Category');
const Review      = require('./Review');
const { Cart, CartItem }   = require('./Cart');
const { Order, OrderItem } = require('./Order');
const OrderEvent           = require('./OrderEvent');

// ─── User ↔ Product (Seller) ────────────────────────────────────────────────
// Một seller (User) có nhiều sản phẩm
User.hasMany(Product, { foreignKey: 'sellerId', as: 'products' });
// Mỗi sản phẩm thuộc về một seller
Product.belongsTo(User, { foreignKey: 'sellerId', as: 'seller' });

// ─── Category ↔ Product ─────────────────────────────────────────────────────
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// ─── Product ↔ Review ───────────────────────────────────────────────────────
Product.hasMany(Review, { foreignKey: 'productId', as: 'reviews' });
Review.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// ─── User (Customer) ↔ Review ───────────────────────────────────────────────
User.hasMany(Review, { foreignKey: 'customerId', as: 'reviews' });
Review.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// ─── User (Customer) ↔ Order ────────────────────────────────────────────────
User.hasMany(Order, { foreignKey: 'customerId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// ─── User (Customer) ↔ Cart ─────────────────────────────────────────────────
User.hasOne(Cart, { foreignKey: 'customerId', as: 'cart' });
Cart.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// ─── CartItem ↔ Product ─────────────────────────────────────────────────────
// orderRoutes.js truy cập item.Product (không alias) → không dùng as ở đây
CartItem.belongsTo(Product, { foreignKey: 'productId' });
Product.hasMany(CartItem, { foreignKey: 'productId' });

// ─── OrderItem ↔ Product ────────────────────────────────────────────────────
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
Product.hasMany(OrderItem, { foreignKey: 'productId', as: 'orderItems' });

// ─── Order ↔ Review (để kiểm tra đã mua chưa) ───────────────────────────────
Order.hasMany(Review, { foreignKey: 'orderId', as: 'reviews' });
Review.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

// ─── Order ↔ OrderEvent (lịch sử trạng thái đơn hàng) ──────────────────────
Order.hasMany(OrderEvent, { foreignKey: 'orderId', as: 'events', onDelete: 'CASCADE' });
OrderEvent.belongsTo(Order, { foreignKey: 'orderId' });
OrderEvent.belongsTo(User, { foreignKey: 'actorId', as: 'actor' });

module.exports = {};
