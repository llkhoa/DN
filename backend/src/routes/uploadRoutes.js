const express = require('express');
const router = express.Router();
const { uploadImages, deleteImage } = require('../controllers/uploadController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Nhận field "images" (nhiều file) từ multipart/form-data
router.post('/images', protect,  upload.array('images', 8), uploadImages);
router.delete('/images/:publicId', protect, deleteImage);

module.exports = router;
