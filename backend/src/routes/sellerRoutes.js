const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Product = require('../models/Product');
const { Order, OrderItem } = require('../models/Order');
const Category = require('../models/Category');
const {
  releaseOrderStock,
  recordOrderEvent,
  sequelize,
} = require('../services/orderService');

// Lấy tất cả sản phẩm của seller này
router.get('/products', protect, authorize('seller'), async (req, res, next) => {
  try {
    const products = await Product.findAll({
      where: { sellerId: req.user.id },
      include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, data: products });
  } catch (error) { next(error); }
});

// Lấy danh sách đơn hàng chứa sản phẩm của seller này (group theo Order)
router.get('/orders', protect, authorize('seller'), async (req, res, next) => {
  try {
    const orders = await Order.findAll({
      include: [{
        model: OrderItem,
        as: 'items',
        where: { sellerId: req.user.id },
        required: true, // INNER JOIN: chỉ lấy orders có ít nhất 1 item của seller
      }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, data: orders });
  } catch (error) { next(error); }
});

// Thống kê doanh thu & đơn hàng của seller
router.get('/stats', protect, authorize('seller'), async (req, res, next) => {
  try {
    const productsCount = await Product.count({ where: { sellerId: req.user.id } });
    
    const orderItems = await OrderItem.findAll({
      where: { sellerId: req.user.id },
      include: [{
        model: Order,
        where: { status: 'delivered' } // chỉ tính đơn giao thành công, không alias vì Order.js đã khai báo không alias
      }]
    });

    const totalRevenue = orderItems.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    const totalSold = orderItems.reduce((sum, item) => sum + item.quantity, 0);

    res.json({
      success: true,
      data: {
        productsCount,
        totalRevenue,
        totalSold
      }
    });
  } catch (error) { next(error); }
});


// Doanh thu theo tháng cho seller (để vẽ biểu đồ thực)
router.get('/revenue/monthly', protect, authorize('seller'), async (req, res, next) => {
  try {
    const { sequelize: db } = require('../config/database');
    const rows = await db.query(
      `SELECT MONTH(oi.createdAt) AS month, YEAR(oi.createdAt) AS year,
       SUM(oi.price * oi.quantity) AS revenue, SUM(oi.quantity) AS totalSold
       FROM OrderItems oi
       JOIN Orders o ON oi.orderId = o.id
       WHERE oi.sellerId = :sellerId AND o.status = 'delivered'
       GROUP BY YEAR(oi.createdAt), MONTH(oi.createdAt)
       ORDER BY year ASC, month ASC LIMIT 12`,
      { type: db.QueryTypes.SELECT, replacements: { sellerId: req.user.id } }
    );
    res.json({ success: true, data: rows });
  } catch (error) { next(error); }
});

// Cập nhật trạng thái đơn hàng cho seller (validate chỉ được chuyển trạng thái hợp lệ)
router.put('/orders/:orderId/status', protect, authorize('seller'), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { status } = req.body;
    const validTransitions = { pending: 'confirmed', confirmed: 'processing', processing: 'shipped', shipped: 'delivered' };
    const order = await Order.findByPk(req.params.orderId, { lock: t.LOCK.UPDATE, transaction: t });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }

    // Kiểm tra đơn có sản phẩm của seller này không
    const hasItem = await OrderItem.findOne({
      where: { orderId: order.id, sellerId: req.user.id },
      transaction: t,
    });
    if (!hasItem) {
      await t.rollback();
      return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật đơn hàng này' });
    }

    if (status === 'cancelled') {
      if (!['pending', 'confirmed', 'processing'].includes(order.status)) {
        await t.rollback();
        return res.status(400).json({ success: false, message: `Không thể hủy đơn ở trạng thái "${order.status}"` });
      }
    } else if (validTransitions[order.status] !== status) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Không thể chuyển từ "${order.status}" sang "${status}"` });
    }

    const updateData = { status };

    // Khi giao thành công: tăng lượt bán, cập nhật đã thanh toán COD (nếu chưa giữ kho trước đó thì trừ kho)
    if (status === 'delivered' && order.status !== 'delivered') {
      const items = await OrderItem.findAll({ where: { orderId: order.id, sellerId: req.user.id }, transaction: t });
      for (const item of items) {
        if (!order.stockReserved) {
          await Product.decrement('stock', { by: item.quantity, where: { id: item.productId }, transaction: t });
        }
        await Product.increment('soldCount', { by: item.quantity, where: { id: item.productId }, transaction: t });
      }
      if (order.paymentMethod === 'cod') {
        updateData.paymentStatus = 'paid';
      }
    }

    if (status === 'cancelled' && order.status !== 'cancelled') {
      await releaseOrderStock(order, t);
    }

    await order.update(updateData, { transaction: t });
    const createdEvent = await recordOrderEvent({
      order,
      actorId: req.user.id,
      status,
      io: null,
      transaction: t,
    });

    await t.commit();

    const io = req.app.get('io');
    if (io && order.customerId) {
      io.to(order.customerId).emit('order_status_updated', {
        orderId: order.id,
        orderCode: order.orderCode,
        status,
        message: `Đơn hàng #${order.orderCode}: ${createdEvent.message}`,
        updatedAt: createdEvent.createdAt || new Date().toISOString(),
      });
    }
    res.json({ success: true, message: 'Đã cập nhật trạng thái đơn hàng', data: order });
  } catch (error) {
    await t.rollback();
    next(error);
  }
});

module.exports = router;
