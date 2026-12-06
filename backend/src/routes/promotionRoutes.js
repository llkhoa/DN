const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Promotion = require('../models/Promotion');
const { Op } = require('sequelize');

// GET /api/promotions/validate/:code — Kiểm tra mã giảm giá (customer)
router.post('/validate', protect, authorize('customer'), async (req, res, next) => {
  try {
    const { code, orderTotal } = req.body;
    if (!code) return res.status(400).json({ success: false, message: 'Vui lòng nhập mã giảm giá' });

    const promo = await Promotion.findOne({
      where: {
        code: code.toUpperCase(),
        isActive: true,
        startDate: { [Op.lte]: new Date() },
        endDate: { [Op.gte]: new Date() },
      },
    });

    if (!promo) {
      return res.status(404).json({ success: false, message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn' });
    }
    if (promo.usageLimit && promo.usedCount >= promo.usageLimit) {
      return res.status(400).json({ success: false, message: 'Mã giảm giá đã hết lượt sử dụng' });
    }
    if (orderTotal < promo.minOrderValue) {
      return res.status(400).json({
        success: false,
        message: `Đơn hàng tối thiểu ${new Intl.NumberFormat('vi-VN').format(promo.minOrderValue)}đ để dùng mã này`,
      });
    }

    let discountAmount = promo.type === 'percent'
      ? (orderTotal * promo.value) / 100
      : promo.value;

    if (promo.maxDiscount && discountAmount > promo.maxDiscount) {
      discountAmount = promo.maxDiscount;
    }

    res.json({
      success: true,
      message: `Áp dụng mã thành công! Giảm ${new Intl.NumberFormat('vi-VN').format(discountAmount)}đ`,
      data: { ...promo.toJSON(), discountAmount },
    });
  } catch (error) { next(error); }
});

// GET /api/promotions — Danh sách tất cả mã (admin)
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const promotions = await Promotion.findAll({ order: [['createdAt', 'DESC']] });
    res.json({ success: true, data: promotions });
  } catch (error) { next(error); }
});

// POST /api/promotions — Tạo mã giảm giá (admin)
router.post('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const promo = await Promotion.create({ ...req.body, code: req.body.code.toUpperCase() });
    res.status(201).json({ success: true, message: 'Đã tạo mã giảm giá', data: promo });
  } catch (error) { next(error); }
});

// PUT /api/promotions/:id — Cập nhật mã (admin)
router.put('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const promo = await Promotion.findByPk(req.params.id);
    if (!promo) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
    await promo.update(req.body);
    res.json({ success: true, message: 'Đã cập nhật', data: promo });
  } catch (error) { next(error); }
});

// DELETE /api/promotions/:id — Xóa mã (admin)
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const promo = await Promotion.findByPk(req.params.id);
    if (!promo) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
    await promo.destroy();
    res.json({ success: true, message: 'Đã xóa mã giảm giá' });
  } catch (error) { next(error); }
});

module.exports = router;
