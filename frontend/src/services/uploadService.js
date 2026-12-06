import api from './api';

const uploadService = {
  // files: mảng các File object lấy từ <input type="file" multiple />
  uploadImages: (files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    // Phải xóa Content-Type mặc định (application/json) khỏi instance để axios
    // tự sinh "multipart/form-data; boundary=..." – nếu không multer sẽ không parse được file
    return api.post('/upload/images', formData, {
      headers: { 'Content-Type': undefined },
    });
  },
  // publicId: mã định danh ảnh trên Cloudinary (vd: "ecommerce/products/abcxyz")
  deleteImage: (publicId) => api.delete(`/upload/images/${encodeURIComponent(publicId)}`),
};

export default uploadService;
