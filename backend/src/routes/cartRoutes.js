const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { Cart, CartItem } = require('../models/Cart');
const Product = require('../models/Product');

// Lấy giỏ hàng
router.get('/', protect, authorize('customer'), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({
      where: { customerId: req.user.id },
      include: [{ model: CartItem, as: 'items', include: [{ model: Product }] }],
    });
    res.json({ success: true, data: cart });
  } catch (error) { next(error); }
});

// Thêm vào giỏ hàng
router.post('/items', protect, authorize('customer'), async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const product = await Product.findByPk(productId);
    if (!product || product.status !== 'approved') {
      return res.status(404).json({ success: false, message: 'Sản phẩm không tồn tại' });
    }
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, message: 'Sản phẩm không đủ hàng' });
    }
    let cart = await Cart.findOne({ where: { customerId: req.user.id } });
    if (!cart) cart = await Cart.create({ customerId: req.user.id });
    let item = await CartItem.findOne({ where: { cartId: cart.id, productId } });
    if (item) {
      await item.increment('quantity', { by: quantity });
    } else {
      item = await CartItem.create({ cartId: cart.id, productId, quantity });
    }
    res.json({ success: true, message: 'Đã thêm vào giỏ hàng', data: item });
  } catch (error) { next(error); }
});

// Xóa item khỏi giỏ
router.delete('/items/:itemId', protect, authorize('customer'), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ where: { customerId: req.user.id } });
    const item = await CartItem.findOne({ where: { id: req.params.itemId, cartId: cart.id } });
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm trong giỏ' });
    await item.destroy();
    res.json({ success: true, message: 'Đã xóa khỏi giỏ hàng' });
  } catch (error) { next(error); }
});

// Cập nhật số lượng item trong giỏ
router.put('/items/:itemId', protect, authorize('customer'), async (req, res, next) => {
  try {
    const { quantity } = req.body;
    if (quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Số lượng phải lớn hơn 0' });
    }
    const cart = await Cart.findOne({ where: { customerId: req.user.id } });
    const item = await CartItem.findOne({ where: { id: req.params.itemId, cartId: cart.id } });
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm trong giỏ' });
    
    const product = await Product.findByPk(item.productId);
    if (!product) return res.status(404).json({ success: false, message: 'Sản phẩm không tồn tại' });
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, message: 'Không đủ hàng trong kho' });
    }
    
    item.quantity = quantity;
    await item.save();
    res.json({ success: true, message: 'Cập nhật số lượng thành công', data: item });
  } catch (error) { next(error); }
});

module.exports = router;
