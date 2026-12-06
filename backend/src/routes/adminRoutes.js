const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Product = require('../models/Product');
const { Order, OrderItem } = require('../models/Order');

// 1. Thống kê toàn hệ thống
router.get('/stats', protect, authorize('admin'), async (req, res, next) => {
  try {
    const totalUsers = await User.count();
    const totalProducts = await Product.count();
    const pendingProducts = await Product.count({ where: { status: 'pending' } });
    
    // Tính tổng doanh thu hệ thống từ các đơn hàng giao thành công
    const orders = await Order.findAll({ where: { status: 'delivered' } });
    const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.finalAmount), 0);
    const totalOrders = await Order.count();

    res.json({
      success: true,
      data: {
        totalUsers,
        totalProducts,
        pendingProducts,
        totalRevenue,
        totalOrders
      }
    });
  } catch (error) { next(error); }
});

// 2. Lấy danh sách sản phẩm đang chờ duyệt
router.get('/products/pending', protect, authorize('admin'), async (req, res, next) => {
  try {
    const products = await Product.findAll({
      where: { status: 'pending' },
      include: [
        { model: User, as: 'seller', attributes: ['id', 'name', 'email'] }
      ],
      order: [['createdAt', 'ASC']]
    });
    res.json({ success: true, data: products });
  } catch (error) { next(error); }
});

// 3. Duyệt sản phẩm (approved hoặc rejected)
router.put('/products/:id/status', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái duyệt không hợp lệ' });
    }
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    }
    await product.update({ status });
    res.json({ success: true, message: `Đã cập nhật trạng thái sản phẩm sang ${status}`, data: product });
  } catch (error) { next(error); }
});

// 4. Lấy danh sách toàn bộ User
router.get('/users', protect, authorize('admin'), async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'phone', 'role', 'isActive', 'createdAt'],
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, data: users });
  } catch (error) { next(error); }
});

// 5. Khoá / Mở khoá tài khoản
router.put('/users/:id/toggle-active', protect, authorize('admin'), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Không thể khoá tài khoản Admin khác' });
    }
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, message: `Đã ${user.isActive ? 'mở khoá' : 'khoá'} tài khoản thành công`, data: user });
  } catch (error) { next(error); }
});

// 6. Lấy tất cả đơn hàng (admin)
router.get('/orders', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const where = status ? { status } : {};
    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        { model: User, as: 'customer', attributes: ['id', 'name', 'email', 'phone'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    res.json({
      success: true,
      data: { orders: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / limit) },
    });
  } catch (error) { next(error); }
});

// 7. Doanh thu theo tháng (cho biểu đồ)
router.get('/revenue/monthly', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { sequelize: db } = require('../config/database');
    const rows = await db.query(
      `SELECT MONTH(createdAt) AS month, YEAR(createdAt) AS year,
       SUM(finalAmount) AS revenue, COUNT(*) AS orderCount
       FROM Orders WHERE status = 'delivered'
       GROUP BY YEAR(createdAt), MONTH(createdAt)
       ORDER BY year ASC, month ASC LIMIT 12`,
      { type: db.QueryTypes.SELECT }
    );
    res.json({ success: true, data: rows });
  } catch (error) { next(error); }
});

// 8. Xuất báo cáo doanh thu CSV (admin)
router.get('/revenue/export', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { sequelize: db } = require('../config/database');
    const rows = await db.query(
      `SELECT YEAR(createdAt) AS year, MONTH(createdAt) AS month,
       COUNT(*) AS orderCount, SUM(finalAmount) AS revenue
       FROM Orders WHERE status = 'delivered'
       GROUP BY YEAR(createdAt), MONTH(createdAt)
       ORDER BY year DESC, month DESC`,
      { type: db.QueryTypes.SELECT }
    );
    const header = 'Nam,Thang,SoDonHang,DoanhThuVND\n';
    const csvRows = rows.map((r) => `${r.year},${r.month},${r.orderCount},${r.revenue || 0}`).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="doanh-thu-shopvn.csv"');
    res.send('\uFEFF' + header + csvRows);
  } catch (error) { next(error); }
});

module.exports = router;
