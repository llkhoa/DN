'use strict';

require('dotenv').config();
const { sequelize } = require('./database');

// Import tất cả models theo đúng thứ tự phụ thuộc (dependency order)
const User     = require('../models/User');
const Category = require('../models/Category');
const Product  = require('../models/Product');
const { Order, OrderItem } = require('../models/Order');
const OrderEvent = require('../models/OrderEvent');
const { Cart, CartItem }   = require('../models/Cart');
const Review   = require('../models/Review');
const Promotion = require('../models/Promotion');

// ─── Thiết lập quan hệ (Associations) ────────────────────────────────────────

// User → Product (seller)
User.hasMany(Product, { foreignKey: 'sellerId', as: 'products', onDelete: 'CASCADE' });
Product.belongsTo(User, { foreignKey: 'sellerId', as: 'seller' });

// Category → Product
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products', onDelete: 'RESTRICT' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// User → Order (customer)
User.hasMany(Order, { foreignKey: 'customerId', as: 'orders', onDelete: 'RESTRICT' });
Order.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// Order → OrderItem (Đã khai báo trong Order.js)
// Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
// OrderItem.belongsTo(Order, { foreignKey: 'orderId' });

// Product → OrderItem
Product.hasMany(OrderItem, { foreignKey: 'productId', as: 'orderItems', onDelete: 'RESTRICT' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// User → Cart (1-1)
User.hasOne(Cart, { foreignKey: 'customerId', as: 'cart', onDelete: 'CASCADE' });
Cart.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// Cart → CartItem (Đã khai báo trong Cart.js)
// Cart.hasMany(CartItem, { foreignKey: 'cartId', as: 'items', onDelete: 'CASCADE' });
// CartItem.belongsTo(Cart, { foreignKey: 'cartId' });

// Product → CartItem
Product.hasMany(CartItem, { foreignKey: 'productId', as: 'cartItems', onDelete: 'CASCADE' });
CartItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// Product → Review
Product.hasMany(Review, { foreignKey: 'productId', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// User → Review (customer)
User.hasMany(Review, { foreignKey: 'customerId', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// Order → Review
Order.hasMany(Review, { foreignKey: 'orderId', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

// ─── Hàm migrate chính ───────────────────────────────────────────────────────

const migrate = async () => {
  try {
    console.log('🔌 Đang kết nối tới database...');
    await sequelize.authenticate();
    console.log('✅ Kết nối MySQL thành công!\n');

    // Lấy tham số dòng lệnh
    const args = process.argv.slice(2);
    const force = args.includes('--force');   // Xoá và tạo lại toàn bộ bảng
    const alter = args.includes('--alter');   // Cập nhật bảng theo model (giữ data)

    if (force) {
      console.log('⚠️  Chế độ --force: Toàn bộ bảng sẽ bị XOÁ và tạo lại!');
      console.log('   (Mọi dữ liệu hiện có sẽ bị mất)\n');
    } else if (alter) {
      console.log('🔄 Chế độ --alter: Cập nhật cấu trúc bảng theo model...\n');
    } else {
      console.log('📋 Chế độ mặc định: Chỉ tạo bảng nếu chưa tồn tại...\n');
    }

    // Sync theo thứ tự phụ thuộc đúng
    const models = [
      { model: User,      name: 'Users' },
      { model: Category,  name: 'Categories' },
      { model: Product,   name: 'Products' },
      { model: Order,     name: 'Orders' },
      { model: OrderItem, name: 'OrderItems' },
      { model: OrderEvent, name: 'OrderEvents' },
      { model: Cart,      name: 'Carts' },
      { model: CartItem,  name: 'CartItems' },
      { model: Review,    name: 'Reviews' },
      { model: Promotion, name: 'Promotions' },
    ];

    for (const { model, name } of models) {
      process.stdout.write(`   ⏳ Đang tạo bảng ${name}...`);
      await model.sync({ force, alter: alter && !force });
      console.log(` ✅`);
    }

    console.log('\n🎉 Migration hoàn tất! Tất cả bảng đã được tạo/cập nhật.');
    console.log('─'.repeat(50));
    console.log('📌 Gợi ý tiếp theo:');
    console.log('   npm run seed   → Thêm dữ liệu mẫu vào database');
    console.log('   npm run dev    → Khởi động server\n');

  } catch (error) {
    console.error('\n❌ Migration thất bại:', error.message);
    if (error.original) {
      console.error('   Chi tiết:', error.original.sqlMessage || error.original.message);
    }
    process.exit(1);
  } finally {
    await sequelize.close();
    console.log('🔌 Đã đóng kết nối database.');
  }
};

migrate();
