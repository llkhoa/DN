const cloudinary = require('../config/cloudinary');

// @desc    Tải lên một hoặc nhiều ảnh, trả về danh sách URL Cloudinary
// @route   POST /api/upload/images
// @access  Private/Seller, Admin
exports.uploadImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn ít nhất một ảnh' });
    }

    // multer-storage-cloudinary đã upload xong tại thời điểm này;
    // req.files[i].path là secure_url, req.files[i].filename là public_id
    const images = req.files.map((file) => ({
      url: file.path,
      publicId: file.filename,
    }));

    res.status(201).json({
      success: true,
      message: `Đã tải lên ${images.length} ảnh thành công`,
      data: images,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Xoá một ảnh khỏi Cloudinary theo publicId
// @route   DELETE /api/upload/images/:publicId
// @access  Private/Seller, Admin
exports.deleteImage = async (req, res, next) => {
  try {
    const { publicId } = req.params;
    // publicId dạng "ecommerce/products/abcxyz" được encode ở URL nên cần decode lại
    const decodedPublicId = decodeURIComponent(publicId);
    const result = await cloudinary.uploader.destroy(decodedPublicId);

    if (result.result !== 'ok' && result.result !== 'not found') {
      return res.status(400).json({ success: false, message: 'Không thể xoá ảnh trên Cloudinary' });
    }

    res.json({ success: true, message: 'Đã xoá ảnh thành công' });
  } catch (error) {
    next(error);
  }
};
