const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Review = require('../models/Review');
const { Order, OrderItem } = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

// GET /api/reviews/product/:productId — Lấy đánh giá của sản phẩm (public)
router.get('/product/:productId', async (req, res, next) => {
  try {
    const reviews = await Review.findAll({
      where: { productId: req.params.productId },
      include: [{ model: User, as: 'customer', attributes: ['id', 'name', 'avatar'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, data: reviews });
  } catch (error) { next(error); }
});

// POST /api/reviews — Tạo đánh giá (chỉ customer đã mua)
router.post('/', protect, authorize('customer'), async (req, res, next) => {
  try {
    const { productId, orderId, rating, comment, images } = req.body;
    if (!productId || !orderId || !rating) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin đánh giá' });
    }

    // Kiểm tra đã mua sản phẩm trong đơn này chưa
    const orderItem = await OrderItem.findOne({
      where: { orderId, productId },
      include: [{ model: Order, where: { customerId: req.user.id, status: 'delivered' } }],
    });
    if (!orderItem) {
      return res.status(403).json({ success: false, message: 'Bạn chỉ có thể đánh giá sản phẩm đã mua và đã nhận hàng' });
    }

    // Kiểm tra đã đánh giá chưa
    const existing = await Review.findOne({ where: { productId, orderId, customerId: req.user.id } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Bạn đã đánh giá sản phẩm này trong đơn hàng này rồi' });
    }

    const review = await Review.create({
      productId, orderId, rating, comment,
      images: images || [],
      customerId: req.user.id,
      isVerifiedPurchase: true,
    });

    // Cập nhật avgRating & reviewCount cho Product
    const allReviews = await Review.findAll({ where: { productId } });
    const avgRating = (allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length).toFixed(1);
    await Product.update(
      { avgRating, reviewCount: allReviews.length },
      { where: { id: productId } }
    );

    const fullReview = await Review.findByPk(review.id, {
      include: [{ model: User, as: 'customer', attributes: ['id', 'name', 'avatar'] }],
    });

    res.status(201).json({ success: true, message: 'Cảm ơn bạn đã đánh giá!', data: fullReview });
  } catch (error) { next(error); }
});

// DELETE /api/reviews/:id — Xóa đánh giá (chủ sở hữu hoặc admin)
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá' });
    if (review.customerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Không có quyền xóa đánh giá này' });
    }
    await review.destroy();

    // Cập nhật lại avgRating
    const remaining = await Review.findAll({ where: { productId: review.productId } });
    const avgRating = remaining.length > 0
      ? (remaining.reduce((s, r) => s + r.rating, 0) / remaining.length).toFixed(1)
      : 0;
    await Product.update({ avgRating, reviewCount: remaining.length }, { where: { id: review.productId } });

    res.json({ success: true, message: 'Đã xóa đánh giá' });
  } catch (error) { next(error); }
});

module.exports = router;
