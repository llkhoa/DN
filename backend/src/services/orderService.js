const { sequelize } = require('../config/database');
const { Order, OrderItem } = require('../models/Order');
const OrderEvent = require('../models/OrderEvent');
const Product = require('../models/Product');
const Promotion = require('../models/Promotion');

const SHIPPING_THRESHOLD = 500000;
const STANDARD_SHIPPING_FEE = 30000;

const ORDER_STATUS_MESSAGES = {
  pending: 'Đặt hàng thành công, chờ cửa hàng xác nhận',
  confirmed: 'Đã xác nhận đơn',
  processing: 'Đang chuẩn bị hàng',
  shipped: 'Đang giao hàng',
  delivered: 'Giao hàng thành công',
  cancelled: 'Đơn hàng đã bị hủy',
  refunded: 'Đơn hàng đã được hoàn tiền',
};

class AppError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/**
 * Validate a promotion record against current time, usage limit, and cart subtotal.
 */
function validatePromotion(promo, cartSubtotal, now = new Date()) {
  if (!promo || !promo.isActive) {
    throw new AppError(404, 'Mã giảm giá không hợp lệ hoặc đã hết hạn');
  }
  if (new Date(promo.startDate) > now || new Date(promo.endDate) < now) {
    throw new AppError(404, 'Mã giảm giá không hợp lệ hoặc đã hết hạn');
  }
  if (promo.usageLimit && promo.usedCount >= promo.usageLimit) {
    throw new AppError(400, 'Mã giảm giá đã hết lượt sử dụng');
  }
  if (cartSubtotal < Number(promo.minOrderValue || 0)) {
    const formatted = new Intl.NumberFormat('vi-VN').format(promo.minOrderValue);
    throw new AppError(400, `Đơn hàng tối thiểu ${formatted}đ để dùng mã này`);
  }
}

/**
 * Compute per-seller totals, shipping fees, and proportional promotion discount.
 */
function calculateQuote(cartItems, promo = null, now = new Date()) {
  if (!cartItems || cartItems.length === 0) {
    return {
      groups: [],
      summary: { sellerCount: 0, subtotal: 0, shippingFee: 0, discountAmount: 0, finalAmount: 0 },
    };
  }

  const sellerMap = new Map();
  for (const item of cartItems) {
    const product = item.Product || item.product;
    if (!product || product.status !== 'approved') {
      throw new AppError(404, `Sản phẩm ${product?.name || ''} không còn kinh doanh`);
    }
    if (product.stock < item.quantity) {
      throw new AppError(
        400,
        `Sản phẩm ${product.name} không đủ số lượng trong kho (Còn lại: ${product.stock})`
      );
    }

    const sellerId = product.sellerId;
    if (!sellerMap.has(sellerId)) {
      sellerMap.set(sellerId, {
        sellerId,
        sellerName: product.seller?.name || 'Cửa hàng',
        items: [],
        subtotal: 0,
        shippingFee: 0,
        discountAmount: 0,
        finalAmount: 0,
      });
    }

    const unitPrice = Number(product.salePrice || product.price);
    const group = sellerMap.get(sellerId);
    group.items.push({
      cartItemId: item.id,
      productId: product.id,
      productName: product.name,
      productImage: Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
      stock: product.stock,
      sellerId,
    });
    group.subtotal += unitPrice * item.quantity;
  }

  const groups = Array.from(sellerMap.values());
  let cartSubtotal = 0;
  let totalShippingFee = 0;

  for (const group of groups) {
    group.shippingFee = group.subtotal < SHIPPING_THRESHOLD ? STANDARD_SHIPPING_FEE : 0;
    cartSubtotal += group.subtotal;
    totalShippingFee += group.shippingFee;
  }

  let totalDiscount = 0;
  if (promo) {
    validatePromotion(promo, cartSubtotal, now);
    totalDiscount =
      promo.type === 'percent'
        ? Math.round((cartSubtotal * Number(promo.value)) / 100)
        : Math.round(Number(promo.value));
    if (promo.maxDiscount) {
      totalDiscount = Math.min(totalDiscount, Math.round(Number(promo.maxDiscount)));
    }
    totalDiscount = Math.min(totalDiscount, cartSubtotal);

    // Phân bổ tiền giảm theo tỷ trọng tiền hàng từng cửa hàng; phần lẻ dồn vào đơn cuối
    let allocated = 0;
    groups.forEach((group, idx) => {
      if (idx === groups.length - 1) {
        group.discountAmount = Math.max(0, totalDiscount - allocated);
      } else {
        const share = cartSubtotal > 0 ? Math.floor((totalDiscount * group.subtotal) / cartSubtotal) : 0;
        group.discountAmount = share;
        allocated += share;
      }
    });
  }

  let grandTotal = 0;
  for (const group of groups) {
    group.finalAmount = Math.max(0, group.subtotal + group.shippingFee - group.discountAmount);
    grandTotal += group.finalAmount;
  }

  return {
    groups,
    summary: {
      sellerCount: groups.length,
      subtotal: cartSubtotal,
      shippingFee: totalShippingFee,
      discountAmount: totalDiscount,
      finalAmount: grandTotal,
    },
  };
}

/**
 * Restore reserved stock when an order is cancelled.
 */
async function releaseOrderStock(order, transaction) {
  if (!order.stockReserved) return;
  const items = await OrderItem.findAll({ where: { orderId: order.id }, transaction });
  for (const item of items) {
    await Product.increment('stock', {
      by: item.quantity,
      where: { id: item.productId },
      transaction,
    });
  }
  await order.update({ stockReserved: false }, { transaction });
}

/**
 * Record an OrderEvent row and emit Socket.IO notification if io is available.
 */
async function recordOrderEvent({ order, actorId, status, message, io = null, transaction = null }) {
  const event = await OrderEvent.create(
    {
      orderId: order.id,
      actorId: actorId || null,
      status,
      message: message || ORDER_STATUS_MESSAGES[status] || `Đơn hàng #${order.orderCode} cập nhật: ${status}`,
    },
    transaction ? { transaction } : undefined
  );

  if (io && order.customerId) {
    io.to(order.customerId).emit('order_status_updated', {
      orderId: order.id,
      orderCode: order.orderCode,
      status,
      message: `Đơn hàng #${order.orderCode}: ${event.message}`,
      updatedAt: event.createdAt || new Date().toISOString(),
    });
  }

  return event;
}

module.exports = {
  SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  ORDER_STATUS_MESSAGES,
  AppError,
  validatePromotion,
  calculateQuote,
  releaseOrderStock,
  recordOrderEvent,
  sequelize,
};
