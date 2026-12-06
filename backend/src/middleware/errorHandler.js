const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  console.error('🔴 Error:', err);

  // Sequelize validation error
  if (err.name === 'SequelizeValidationError') {
    const message = err.errors.map((e) => e.message).join(', ');
    return res.status(400).json({ success: false, message });
  }

  // Sequelize unique constraint
  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors[0]?.path || 'field';
    return res.status(400).json({ success: false, message: `${field} đã tồn tại` });
  }

  // JWT error
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Token không hợp lệ' });
  }

  // Multer error (upload ảnh)
  if (err.name === 'MulterError') {
    let message = 'Tải ảnh lên thất bại';
    if (err.code === 'LIMIT_FILE_SIZE') message = 'Kích thước ảnh vượt quá 5MB';
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') message = 'Chỉ được tải lên tối đa 8 ảnh mỗi lần';
    return res.status(400).json({ success: false, message });
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Lỗi server, vui lòng thử lại sau',
  });
};

module.exports = errorHandler;
