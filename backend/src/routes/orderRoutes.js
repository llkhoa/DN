const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { protect, authorize } = require('../middleware/auth');
const { Order, OrderItem } = require('../models/Order');
const OrderEvent = require('../models/OrderEvent');
const { Cart, CartItem } = require('../models/Cart');
const Product = require('../models/Product');
const Promotion = require('../models/Promotion');
const User = require('../models/User');
const {
  AppError,
  calculateQuote,
  releaseOrderStock,
  recordOrderEvent,
  sequelize,
} = require('../services/orderService');

// POST /api/orders/quote — Xem báo giá tách theo từng cửa hàng trước khi đặt
router.post('/quote', protect, authorize('customer'), async (req, res, next) => {
  try {
    const { promotionCode } = req.body;
    const cart = await Cart.findOne({
      where: { customerId: req.user.id },
      include: [{
        model: CartItem,
        as: 'items',
        include: [{
          model: Product,
          include: [{ model: User, as: 'seller', attributes: ['id', 'name'] }],
        }],
      }],
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      return res.json({
        success: true,
        data: calculateQuote([], null),
      });
    }

    let promo = null;
    if (promotionCode) {
      promo = await Promotion.findOne({ where: { code: String(promotionCode).trim().toUpperCase() } });
    }

    const quote = calculateQuote(cart.items, promo);
    res.json({ success: true, data: quote });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.status).json({ success: false, message: error.message, data: error.data });
    }
    next(error);
  }
});

// POST /api/orders — Đặt hàng từ giỏ hàng hiện tại (tách đơn theo cửa hàng trong 1 transaction)
router.post('/', protect, authorize('customer'), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { shippingAddress, paymentMethod, note, promotionCode, expectedTotal, confirmedTotal } = req.body;

    if (!shippingAddress || !paymentMethod) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Thiếu thông tin giao hàng hoặc phương thức thanh toán' });
    }

    if (paymentMethod !== 'cod') {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Hệ thống hiện chỉ chấp nhận thanh toán khi nhận hàng (COD)' });
    }

    const cart = await Cart.findOne({
      where: { customerId: req.user.id },
      include: [{ model: CartItem, as: 'items' }],
      transaction: t,
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Giỏ hàng của bạn đang trống' });
    }

    // Khóa các dòng Product theo thứ tự id tăng dần để tránh deadlock khi đặt đồng thời
    const productIds = [...new Set(cart.items.map((i) => i.productId))].sort();
    const lockedProducts = await Product.findAll({
      where: { id: productIds },
      order: [['id', 'ASC']],
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    const productMap = new Map(lockedProducts.map((p) => [p.id, p]));

    const itemsWithProducts = cart.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      Product: productMap.get(item.productId),
    }));

    let promo = null;
    if (promotionCode) {
      promo = await Promotion.findOne({
        where: { code: String(promotionCode).trim().toUpperCase() },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
    }

    const quote = calculateQuote(itemsWithProducts, promo);

    // Kiểm tra tổng tiền khách đã xác nhận ở bước báo giá
    const clientTotal = expectedTotal ?? confirmedTotal;
    if (clientTotal !== undefined && clientTotal !== null) {
      if (Math.round(Number(clientTotal)) !== Math.round(quote.summary.finalAmount)) {
        await t.rollback();
        return res.status(409).json({
          success: false,
          message: 'Giá sản phẩm hoặc khuyến mãi đã thay đổi, vui lòng xác nhận lại tổng tiền mới',
          data: quote,
        });
      }
    }

    const createdOrders = [];
    const io = req.app.get('io');

    for (let i = 0; i < quote.groups.length; i++) {
      const group = quote.groups[i];
      const orderCode = 'SVN' + Date.now().toString().slice(-8) + String(i) + Math.floor(Math.random() * 10);

      const order = await Order.create(
        {
          orderCode,
          customerId: req.user.id,
          status: 'pending',
          totalAmount: group.subtotal,
          discountAmount: group.discountAmount,
          shippingFee: group.shippingFee,
          finalAmount: group.finalAmount,
          shippingAddress,
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          note,
          promotionCode: promo ? promo.code : null,
          stockReserved: true,
        },
        { transaction: t }
      );

      for (const item of group.items) {
        await OrderItem.create(
          {
            orderId: order.id,
            productId: item.productId,
            productName: item.productName,
            productImage: item.productImage,
            quantity: item.quantity,
            price: item.unitPrice,
            sellerId: item.sellerId,
          },
          { transaction: t }
        );

        const product = productMap.get(item.productId);
        await product.decrement('stock', { by: item.quantity, transaction: t });
      }

      await recordOrderEvent({
        order,
        actorId: req.user.id,
        status: 'pending',
        message: 'Đặt hàng thành công, chờ cửa hàng xác nhận',
        io: null,
        transaction: t,
      });

      createdOrders.push(order);
    }

    if (promo) {
      await promo.increment('usedCount', { by: 1, transaction: t });
    }

    await CartItem.destroy({ where: { cartId: cart.id }, transaction: t });
    await t.commit();

    if (io) {
      for (const order of createdOrders) {
        io.to(req.user.id).emit('order_status_updated', {
          orderId: order.id,
          orderCode: order.orderCode,
          status: 'pending',
          message: `Đơn hàng #${order.orderCode} đã được tạo thành công!`,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Đặt hàng thành công!',
      data: createdOrders,
    });
  } catch (error) {
    await t.rollback();
    if (error instanceof AppError) {
      return res.status(error.status).json({ success: false, message: error.message, data: error.data });
    }
    next(error);
  }
});

// GET /api/orders — Lấy danh sách đơn hàng của khách hàng (kèm items và lịch sử sự kiện)
router.get('/', protect, authorize('customer'), async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const where = { customerId: req.user.id };
    if (status) where.status = status;
    if (search) where.orderCode = { [Op.like]: `%${search.trim()}%` };

    const orders = await Order.findAll({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        { model: OrderEvent, as: 'events' },
      ],
      order: [
        ['createdAt', 'DESC'],
        [{ model: OrderEvent, as: 'events' }, 'createdAt', 'ASC'],
      ],
    });
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/:id — Lấy chi tiết 1 đơn hàng
router.get('/:id', protect, async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    if (req.user.role === 'customer') where.customerId = req.user.id;

    const order = await Order.findOne({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        { model: OrderEvent, as: 'events' },
      ],
      order: [[{ model: OrderEvent, as: 'events' }, 'createdAt', 'ASC']],
    });
    if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
});

// POST /api/orders/:id/cancel — Customer hủy đơn hàng (chỉ khi đang pending)
router.post('/:id/cancel', protect, authorize('customer'), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const order = await Order.findOne({
      where: { id: req.params.id, customerId: req.user.id },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }
    if (order.status !== 'pending') {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xác nhận' });
    }

    await releaseOrderStock(order, t);
    await order.update({ status: 'cancelled' }, { transaction: t });
    await recordOrderEvent({
      order,
      actorId: req.user.id,
      status: 'cancelled',
      message: 'Khách hàng đã hủy đơn hàng',
      io: null,
      transaction: t,
    });

    await t.commit();
    res.json({ success: true, message: 'Đã hủy đơn hàng thành công', data: order });
  } catch (error) {
    await t.rollback();
    next(error);
  }
});

// PUT /api/orders/:id/status — Admin/Seller cập nhật trạng thái đơn hàng
router.put('/:id/status', protect, authorize('seller', 'admin'), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { status, paymentStatus } = req.body;
    const validTransitions = {
      pending: 'confirmed',
      confirmed: 'processing',
      processing: 'shipped',
      shipped: 'delivered',
    };

    const order = await Order.findByPk(req.params.id, { lock: t.LOCK.UPDATE, transaction: t });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }

    if (req.user.role === 'seller') {
      const hasItem = await OrderItem.findOne({
        where: { orderId: order.id, sellerId: req.user.id },
        transaction: t,
      });
      if (!hasItem) {
        await t.rollback();
        return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật đơn hàng này' });
      }
    }

    if (status) {
      if (status === 'cancelled') {
        if (!['pending', 'confirmed', 'processing'].includes(order.status)) {
          await t.rollback();
          return res.status(400).json({ success: false, message: `Không thể hủy đơn ở trạng thái "${order.status}"` });
        }
      } else if (validTransitions[order.status] !== status) {
        await t.rollback();
        return res.status(400).json({ success: false, message: `Không thể chuyển từ "${order.status}" sang "${status}"` });
      }
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (paymentStatus) updateData.paymentStatus = paymentStatus;

    if (status === 'delivered' && order.status !== 'delivered') {
      const items = await OrderItem.findAll({ where: { orderId: order.id }, transaction: t });
      for (const item of items) {
        if (!order.stockReserved) {
          await Product.decrement('stock', { by: item.quantity, where: { id: item.productId }, transaction: t });
        }
        await Product.increment('soldCount', { by: item.quantity, where: { id: item.productId }, transaction: t });
      }
      if (order.paymentMethod === 'cod' && !paymentStatus) {
        updateData.paymentStatus = 'paid';
      }
    }

    if (status === 'cancelled' && order.status !== 'cancelled') {
      await releaseOrderStock(order, t);
    }

    await order.update(updateData, { transaction: t });

    const io = req.app.get('io');
    let createdEvent = null;
    if (status) {
      createdEvent = await recordOrderEvent({
        order,
        actorId: req.user.id,
        status,
        io: null,
        transaction: t,
      });
    }

    await t.commit();

    if (status && io && createdEvent && order.customerId) {
      io.to(order.customerId).emit('order_status_updated', {
        orderId: order.id,
        orderCode: order.orderCode,
        status,
        message: `Đơn hàng #${order.orderCode}: ${createdEvent.message}`,
        updatedAt: createdEvent.createdAt || new Date().toISOString(),
      });
    }

    res.json({ success: true, message: 'Cập nhật trạng thái đơn hàng thành công', data: order });
  } catch (error) {
    await t.rollback();
    next(error);
  }
});

module.exports = router;
