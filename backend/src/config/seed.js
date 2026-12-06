'use strict';

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { sequelize } = require('./database');
const Category = require('../models/Category');
const User = require('../models/User');

const CATEGORIES = [
  {
    name: 'Điện tử',
    slug: 'dien-tu',
    description: 'Thiết bị điện tử, điện thoại, laptop, phụ kiện công nghệ',
    isActive: true,
    sortOrder: 1,
  },
  {
    name: 'Thời trang',
    slug: 'thoi-trang',
    description: 'Quần áo, giày dép, túi xách và phụ kiện thời trang',
    isActive: true,
    sortOrder: 2,
  },
  {
    name: 'Gia dụng',
    slug: 'gia-dung',
    description: 'Đồ gia dụng, thiết bị nhà bếp và chăm sóc nhà cửa',
    isActive: true,
    sortOrder: 3,
  },
  {
    name: 'Sách',
    slug: 'sach',
    description: 'Sách văn học, kinh tế, công nghệ và giáo trình',
    isActive: true,
    sortOrder: 4,
  },
];

const seed = async () => {
  try {
    console.log('🔌 Đang kết nối tới MySQL...');
    await sequelize.authenticate();
    console.log('✅ Kết nối thành công!');

    // 1. Insert 4 danh mục
    for (const cat of CATEGORIES) {
      await Category.findOrCreate({
        where: { slug: cat.slug },
        defaults: cat,
      });
    }
    const categoryCount = await Category.count();
    console.log(`✅ Đã đồng bộ danh mục (Tổng hiện có: ${categoryCount} danh mục).`);

    // 2. Insert 1000 user role customer (hash mật khẩu 1 lần để bulkCreate nhanh)
    const hashedPassword = await bcrypt.hash('123456', 10);
    const users = [];
    for (let i = 1; i <= 1000; i++) {
      users.push({
        id: uuidv4(),
        name: `Customer ${i}`,
        email: `customer${i}@gmail.com`,
        password: hashedPassword,
        role: 'customer',
        isActive: true,
        isEmailVerified: true,
      });
    }

    await User.bulkCreate(users, {
      ignoreDuplicates: true,
      validate: false,
    });

    const customerCount = await User.count({ where: { role: 'customer' } });
    console.log(`✅ Đã insert xong 1000 customer (Tổng user role customer hiện có: ${customerCount}).`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi khi seed dữ liệu:', error.message);
    process.exit(1);
  }
};

seed();
