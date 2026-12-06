
=======
# 🛒 ShopVN - Nền Tảng Thương Mại Điện Tử Đa Danh Mục

---

## 📁 Cấu Trúc Dự Án

```
ecommerce-platform/
├── backend/                    # Node.js + Express API
│   └── src/
│       ├── config/             # Cấu hình DB, email...
│       ├── controllers/        # Xử lý logic request
│       │   ├── authController.js
│       │   ├── productController.js
│       │   └── ...
│       ├── middleware/         # auth, errorHandler...
│       ├── models/             # Sequelize ORM models
│       │   ├── User.js
│       │   ├── Product.js
│       │   ├── Category.js
│       │   ├── Order.js + OrderItem.js
│       │   ├── Cart.js + CartItem.js
│       │   ├── Review.js
│       │   └── Promotion.js
│       ├── routes/             # Express routes
│       ├── services/           # Business logic
│       └── utils/              # Helper functions
├── frontend/                   # React.js
│   └── src/
│       ├── contexts/           # React Context (Auth, Cart)
│       ├── hooks/              # Custom hooks
│       ├── pages/              # Pages theo role
│       │   ├── auth/           # Login, Register
│       │   ├── product/        # List, Detail
│       │   ├── cart/           # Giỏ hàng
│       │   ├── order/          # Đặt hàng, tracking
│       │   ├── seller/         # Dashboard người bán
│       │   └── admin/          # Dashboard quản trị
│       ├── services/           # API calls (axios)
│       └── utils/              # Format tiền, ngày...
├── docker-compose.yml
└── README.md
```

---

## 🚀 Khởi Chạy Nhanh

### Cách 1: Chạy bằng Docker (khuyên dùng)
```bash
# Clone hoặc tạo file .env từ .env.example
cp backend/.env.example backend/.env

# Khởi chạy toàn bộ hệ thống
docker-compose up -d

# Xem logs
docker-compose logs -f
```

### Cách 2: Chạy thủ công

**Backend:**
```bash
cd backend
npm install
cp .env.example .env        # Điền thông tin DB và các key
npm run dev                 # Chạy ở http://localhost:5000
```

**Frontend:**
```bash
cd frontend
npm install
npm start                   # Chạy ở http://localhost:3000
```

---

## 🗃️ Cơ Sở Dữ Liệu (MySQL)

| Model         | Mô tả                          |
|---------------|-------------------------------|
| `User`        | Tài khoản (customer/seller/admin) |
| `Category`    | Danh mục (có cây cha-con)     |
| `Product`     | Sản phẩm + hình ảnh JSON      |
| `Order`       | Đơn hàng                      |
| `OrderItem`   | Chi tiết sản phẩm trong đơn   |
| `Cart`        | Giỏ hàng                      |
| `CartItem`    | Sản phẩm trong giỏ            |
| `Review`      | Đánh giá sản phẩm             |
| `Promotion`   | Mã giảm giá                   |

---

## 🔌 API Endpoints Chính

| Method | Endpoint                 | Mô tả                    | Auth |
|--------|--------------------------|--------------------------|------|
| POST   | `/api/auth/register`     | Đăng ký                  | ❌   |
| POST   | `/api/auth/login`        | Đăng nhập                | ❌   |
| GET    | `/api/auth/me`           | Thông tin user hiện tại  | ✅   |
| GET    | `/api/products`          | Danh sách sản phẩm       | ❌   |
| GET    | `/api/products/:slug`    | Chi tiết sản phẩm        | ❌   |
| POST   | `/api/products`          | Tạo sản phẩm             | Seller |
| GET    | `/api/cart`              | Xem giỏ hàng             | Customer |
| POST   | `/api/cart/items`        | Thêm vào giỏ             | Customer |
| GET    | `/api/orders`            | Danh sách đơn hàng       | Customer |
| POST   | `/api/orders`            | Đặt hàng                 | Customer |
| GET    | `/api/categories`        | Danh mục sản phẩm        | ❌   |

---


## 💡 Tính Năng Nổi Bật (Triển khai sau)

- [ ] Real-time notifications với Socket.IO
- [ ] Gợi ý sản phẩm đơn giản (cùng danh mục)
- [ ] Tìm kiếm fulltext
- [ ] Dashboard thống kê doanh thu với biểu đồ (Recharts)
- [ ] Tích hợp thanh toán VNPay

---

## 🛠️ Tech Stack

| Tầng | Công nghệ |
|------|-----------|
| Frontend | React 18 + React Router v6 |
| State | Context API + useReducer |
| HTTP | Axios (auto refresh token) |
| Backend | Node.js + Express 4 |
| ORM | Sequelize 6 |
| Database | MySQL 8 |
| Auth | JWT (access + refresh token) |
| Real-time | Socket.IO |
| Storage | Cloudinary |
| Deploy | Docker Compose |
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181758" src="https://github.com/user-attachments/assets/68e0fa06-8d9b-4b67-ad61-4b534a4569ff" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181747" src="https://github.com/user-attachments/assets/502cf33c-f82d-420d-8f70-e4818734a66f" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181732" src="https://github.com/user-attachments/assets/69e71c8e-fffc-4692-b9a2-a962d239399f" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181553" src="https://github.com/user-attachments/assets/114d43d8-9616-47f9-beae-b15259a700b1" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181534" src="https://github.com/user-attachments/assets/0675990a-bd04-4f86-8437-8dd28d5c6e2f" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181522" src="https://github.com/user-attachments/assets/31da290b-a0e9-40c1-970c-8706bd4fdab8" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181508" src="https://github.com/user-attachments/assets/d4e9d274-bb68-4f1c-ad57-f7b3407a7e2e" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181438" src="https://github.com/user-attachments/assets/9de5626e-d474-4717-8f2f-646a848747a5" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181408" src="https://github.com/user-attachments/assets/e4c840ce-7cb8-4e00-88e6-983095b66e22" />
<img width="1920" height="1080" alt="Screenshot 2026-07-15 181343" src="https://github.com/user-attachments/assets/06bda00b-0ca4-4838-816d-0e4a1095a8fd" />
<img width="1042" height="870" alt="Screenshot 2026-07-15 181300" src="https://github.com/user-attachments/assets/d0fa1f9f-c136-445e-905c-b8cf0f28b28d" />

