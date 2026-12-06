const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');

// GET /api/users/profile — Xem profile bản thân
router.get('/profile', protect, async (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.user.id, name: req.user.name, email: req.user.email,
      phone: req.user.phone, avatar: req.user.avatar, role: req.user.role,
      isEmailVerified: req.user.isEmailVerified, createdAt: req.user.createdAt,
    },
  });
});

// PUT /api/users/profile — Cập nhật profile
router.put('/profile', protect, async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body;
    await req.user.update({ name, phone, avatar });
    res.json({
      success: true,
      message: 'Cập nhật thông tin thành công!',
      data: {
        id: req.user.id, name: req.user.name, email: req.user.email,
        phone: req.user.phone, avatar: req.user.avatar, role: req.user.role,
      },
    });
  } catch (error) { next(error); }
});

// PUT /api/users/change-password
router.put('/change-password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ mật khẩu' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }
    const user = await User.findByPk(req.user.id);
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
  } catch (error) { next(error); }
});

// GET /api/users/:id/shop-info 
router.get('/:id/shop-info', async (req, res, next) => {
  try {
    const Product = require('../models/Product');
    const Category = require('../models/Category');

    const seller = await User.findOne({
      where: { id: req.params.id, role: 'seller' },
      attributes: ['id', 'name', 'avatar', 'createdAt']
    });

    if (!seller) {
      return res.status(404).json({ success: false, message: 'Cửa hàng không tồn tại hoặc không hoạt động.' });
    }

    // Đếm số sản phẩm đã duyệt
    const productCount = await Product.count({
      where: { sellerId: seller.id, status: 'approved' }
    });

    // Lấy các danh mục mà cửa hàng này có sản phẩm
    const categories = await Category.findAll({
      include: [{
        model: Product,
        as: 'products',
        where: { sellerId: seller.id, status: 'approved' },
        attributes: []
      }],
      group: ['Category.id']
    });

    res.json({
      success: true,
      data: {
        seller,
        productCount,
        categories
      }
    });
  } catch (error) { next(error); }
});

module.exports = router;
