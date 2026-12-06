const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');
const { Op } = require('sequelize');

// @desc    Lấy danh sách sản phẩm (có filter, search, pagination)
// @route   GET /api/products
// @access  Public
exports.getProducts = async (req, res, next) => {
  try {
    const {
      page = 1, limit = 20, keyword, categoryId, sellerId,
      minPrice, maxPrice, sortBy = 'createdAt', sortOrder = 'DESC',
    } = req.query;
    const where = { status: 'approved' };
    if (keyword) {
      where.name = { [Op.like]: `%${keyword}%` };
    }
    if (categoryId) where.categoryId = categoryId;
    if (sellerId) where.sellerId = sellerId;
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = minPrice;
      if (maxPrice) where.price[Op.lte] = maxPrice;
    }
    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: User, as: 'seller', attributes: ['id', 'name'] },
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    res.json({
      success: true,
      data: {
        products: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) { next(error); }
};

// @desc    Lấy chi tiết sản phẩm
// @route   GET /api/products/:slug
// @access  Public
exports.getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      where: { slug: req.params.slug, status: 'approved' },
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: User, as: 'seller', attributes: ['id', 'name', 'avatar'] },
      ],
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Sản phẩm không tồn tại' });
    }
    await product.increment('viewCount');
    res.json({ success: true, data: product });
  } catch (error) { next(error); }
};

// @desc    Tạo sản phẩm mới (seller)
// @route   POST /api/products
// @access  Private/Seller
exports.createProduct = async (req, res, next) => {
  try {
    const { name, description, price, salePrice, stock, categoryId, attributes, images } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/gi, '-') + '-' + Date.now();
    const finalSku = Product.generateSku();
    const product = await Product.create({
      name, slug, description, price, salePrice, stock, sku: finalSku,
      categoryId, sellerId: req.user.id,
      attributes: attributes || {},
      images: images || [],
      status: 'pending', // chờ admin duyệt
    });
    res.status(201).json({ success: true, message: 'Sản phẩm đã được gửi duyệt!', data: product });
  } catch (error) { next(error); }
};

// @desc    Cập nhật sản phẩm (seller)
// @route   PUT /api/products/:id
// @access  Private/Seller
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      where: { id: req.params.id, sellerId: req.user.id },
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Sản phẩm không tồn tại' });
    }
    const updateData = { ...req.body };
    delete updateData.sku; // Không cho chỉnh sửa mã SKU tự động
    await product.update(updateData);
    res.json({ success: true, message: 'Cập nhật sản phẩm thành công', data: product });
  } catch (error) { next(error); }
};

// @desc    Xóa sản phẩm (seller)
// @route   DELETE /api/products/:id
// @access  Private/Seller
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      where: { id: req.params.id, sellerId: req.user.id },
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Sản phẩm không tồn tại' });
    }
    await product.update({ status: 'inactive' });
    res.json({ success: true, message: 'Đã xóa sản phẩm' });
  } catch (error) { next(error); }
};
