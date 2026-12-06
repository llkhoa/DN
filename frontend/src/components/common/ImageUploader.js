import React, { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import uploadService from '../../services/uploadService';

/**
 * Component chọn & tải nhiều ảnh lên Cloudinary (qua backend).
 *
 * Props:
 * - images: mảng object [{ url, publicId }] - ảnh đã có (controlled từ component cha)
 * - onChange: (images) => void - gọi mỗi khi danh sách ảnh thay đổi (thêm/xoá)
 * - maxImages: số ảnh tối đa, mặc định 8
 */
const ImageUploader = ({ images = [], onChange, maxImages = 8, hint = true }) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (images.length + files.length > maxImages) {
      toast.error(`Chỉ được tối đa ${maxImages} ảnh`);
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const res = await uploadService.uploadImages(files);
      if (res.success) {
        onChange([...images, ...res.data]);
        toast.success(res.message || 'Tải ảnh lên thành công');
      }
    } catch (err) {
      toast.error(err.message || 'Tải ảnh lên thất bại, vui lòng thử lại');
    } finally {
      setUploading(false);
      e.target.value = ''; // reset input để có thể chọn lại cùng file nếu cần
    }
  };

  const handleRemoveImage = async (index) => {
    const image = images[index];
    // Xoá khỏi UI ngay để phản hồi nhanh, đồng thời gọi API xoá trên Cloudinary ở background
    onChange(images.filter((_, i) => i !== index));
    if (image?.publicId) {
      try {
        await uploadService.deleteImage(image.publicId);
      } catch (err) {
        // Không chặn người dùng nếu xoá trên Cloudinary thất bại (ví dụ ảnh đã bị xoá trước đó)
        console.error('Lỗi xoá ảnh trên Cloudinary:', err);
      }
    }
  };

  return (
    <div className="image-uploader">
      <div className="image-uploader-grid">
        {images.map((img, index) => (
          <div className="image-uploader-thumb" key={img.publicId || img.url}>
            <img src={img.url} alt={`Ảnh sản phẩm ${index + 1}`} />
            <button
              type="button"
              className="image-uploader-remove-btn"
              onClick={() => handleRemoveImage(index)}
              title="Xoá ảnh này"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
            {index === 0 && <span className="image-uploader-cover-badge">Ảnh đại diện</span>}
          </div>
        ))}

        {images.length < maxImages && (
          <button
            type="button"
            className="image-uploader-add-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <i className="fa-solid fa-spinner fa-spin"></i>
            ) : (
              <>
                <i className="fa-solid fa-camera"></i>
                <span>Thêm ảnh</span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/webp, image/gif"
        multiple
        style={{ display: 'none' }}
        onChange={handleFilesSelected}
      />

      {hint && (
        <p className="image-uploader-hint">
          Ảnh đầu tiên sẽ là ảnh đại diện sản phẩm. Tối đa {maxImages} ảnh, mỗi ảnh không quá 5MB.
        </p>
      )}
    </div>
  );
};

export default ImageUploader;
