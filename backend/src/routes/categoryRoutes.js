const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const { protect, authorize } = require('../middleware/auth');

router.get('/', async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      where: { parentId: null, isActive: true },
      include: [{ model: Category, as: 'children', where: { isActive: true }, required: false }],
      order: [['sortOrder', 'ASC']],
    });
    res.json({ success: true, data: categories });
  } catch (error) { next(error); }
});

router.post('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { name, description, parentId, image } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    const category = await Category.create({ name, slug, description, parentId, image });
    res.status(201).json({ success: true, data: category });
  } catch (error) { next(error); }
});

module.exports = router;
