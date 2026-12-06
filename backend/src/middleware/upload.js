const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// Lưu trực tiếp lên Cloudinary, không cần ghi file tạm ra đĩa server
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'ecommerce/products', // ảnh sản phẩm được nhóm vào 1 folder riêng trên Cloudinary
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    transformation: [{ width: 1200, height: 1200, crop: 'limit' }], // tránh ảnh quá khổ chiếm dung lượng
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ được tải lên tệp hình ảnh (jpg, png, webp, gif...)'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB mỗi ảnh
    files: 8, // tối đa 8 ảnh mỗi lần upload
  },
});

module.exports = upload;
