# 🏪 Hệ thống Quản lý Bán hàng (Sales Management System)

[![Node.js](https://img.shields.io/badge/Node.js-16+-green.svg)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4.4+-green.svg)](https://www.mongodb.com/)
[![Express.js](https://img.shields.io/badge/Express.js-4.18+-blue.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Hệ thống quản lý bán hàng toàn diện được xây dựng với Node.js, Express.js và MongoDB. Hệ thống cung cấp đầy đủ các tính năng quản lý sản phẩm, đơn hàng, khách hàng, tồn kho và báo cáo doanh thu.

## 🎯 Mục tiêu Dự án

- ✅ Giảm sai sót trong quá trình tính tiền và thanh toán
- ✅ Quản lý kho hàng chính xác và hiệu quả  
- ✅ Tự động hóa quy trình bán hàng và báo cáo
- ✅ Cải thiện trải nghiệm khách hàng và nhân viên
- ✅ Hỗ trợ nhiều phương thức thanh toán
- ✅ Hệ thống loyalty program cho khách hàng

## 🚀 Tính năng Chính

### 🔐 Authentication & Authorization
- JWT-based authentication
- Role-based access control (Admin, Manager, Cashier, Warehouse)
- Account lockout và rate limiting
- Password hashing với bcrypt

### 📦 Quản lý Sản phẩm
- CRUD operations cho sản phẩm
- Upload và quản lý hình ảnh
- Phân loại sản phẩm theo danh mục
- Quản lý mã vạch và SKU
- Tìm kiếm và lọc sản phẩm

### 🛒 Quản lý Đơn hàng
- Tạo đơn hàng với validation tồn kho
- Hỗ trợ nhiều phương thức thanh toán
- Xử lý khuyến mãi và mã giảm giá
- Tracking trạng thái đơn hàng
- In hóa đơn tự động

### 👥 Quản lý Khách hàng
- Profile khách hàng chi tiết
- Hệ thống membership tiers (Bronze → Diamond)
- Loyalty points program
- Lịch sử mua hàng
- Referral system

### 📊 Quản lý Tồn kho
- Real-time inventory tracking
- Nhập/xuất kho với audit trail
- Cảnh báo tồn kho thấp
- Kiểm kê tồn kho
- Báo cáo định giá tồn kho

### 📈 Báo cáo & Analytics
- Báo cáo doanh thu theo thời gian
- Top sản phẩm bán chạy
- Phân tích khách hàng
- Export Excel/PDF
- Dashboard tổng quan

### 🎁 Hệ thống Khuyến mãi
- Tạo mã giảm giá linh hoạt
- Áp dụng theo sản phẩm/danh mục
- Giới hạn sử dụng và thời gian
- Tracking hiệu quả khuyến mãi

## 🛠️ Công nghệ Sử dụng

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - ODM cho MongoDB
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **Multer** - File upload
- **ExcelJS** - Export Excel reports

### Security
- **Helmet** - Security headers
- **CORS** - Cross-origin resource sharing
- **Rate Limiting** - API protection
- **Input Validation** - Data sanitization

## 📋 Yêu cầu Hệ thống

- **Node.js** >= 16.0.0
- **MongoDB** >= 4.4
- **npm** hoặc **yarn**
- **RAM** >= 4GB (khuyến nghị)
- **Disk Space** >= 1GB

## ⚡ Cài đặt Nhanh

### 1. Clone Repository
```bash
git clone https://github.com/DYBInh2k5/BA_Project.git
cd BA_Project
```

### 2. Cài đặt Dependencies
```bash
npm install
```

### 3. Cấu hình Environment
```bash
cp .env.example .env
# Chỉnh sửa file .env với thông tin của bạn
```

### 4. Tạo thư mục Upload
```bash
mkdir -p uploads/products
```

### 5. Khởi động Server
```bash
npm run dev
```

### 6. Tạo Admin User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "admin123",
    "fullName": "Administrator",
    "role": "admin"
  }'
```

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication
- `POST /auth/register` - Đăng ký người dùng
- `POST /auth/login` - Đăng nhập
- `GET /auth/me` - Thông tin user hiện tại

### Products
- `GET /products` - Danh sách sản phẩm
- `POST /products` - Tạo sản phẩm mới
- `PUT /products/:id` - Cập nhật sản phẩm
- `DELETE /products/:id` - Xóa sản phẩm

### Orders
- `GET /orders` - Danh sách đơn hàng
- `POST /orders` - Tạo đơn hàng mới
- `PUT /orders/:id/confirm` - Xác nhận đơn hàng

### Customers
- `GET /customers` - Danh sách khách hàng
- `POST /customers` - Tạo khách hàng mới
- `PUT /customers/:id` - Cập nhật khách hàng

Xem chi tiết tại [README-SETUP.md](README-SETUP.md)

## 🏗️ Cấu trúc Dự án

```
├── models/              # Database models
│   ├── User.js         # User model với roles
│   ├── Product.js      # Product model
│   ├── Order.js        # Order model
│   └── Customer.js     # Customer model
├── routes/             # API routes
│   ├── auth.js         # Authentication routes
│   ├── products.js     # Product management
│   ├── orders.js       # Order processing
│   ├── customers.js    # Customer management
│   ├── inventory.js    # Inventory management
│   ├── reports.js      # Reports & analytics
│   └── users.js        # User management
├── middleware/         # Custom middleware
│   └── auth.js         # Authentication middleware
├── uploads/            # File uploads
├── requirements/       # Business requirements
├── workflow-diagrams/  # Process diagrams
└── test-scenarios/     # Test cases
```

## 🧪 Testing

### Chạy Tests
```bash
npm test
```

### Test Coverage
```bash
npm run test:coverage
```

### API Testing
Sử dụng file `demo-simple.ps1` để test các API:
```bash
.\demo-simple.ps1
```

## 📊 Business Analysis

Dự án được phát triển dựa trên phân tích nghiệp vụ chi tiết:

- [Bảng Phân tích Nghiệp vụ](business-analysis-table.md)
- [Yêu cầu Chức năng](requirements/functional-requirements.md)
- [Yêu cầu Phi chức năng](requirements/non-functional-requirements.md)
- [Sơ đồ Quy trình](workflow-diagrams/)
- [Test Cases](test-scenarios/test-cases.md)

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Docker (Optional)
```bash
docker build -t sales-management .
docker run -p 5000:5000 sales-management
```

## 🤝 Đóng góp

1. Fork repository
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.

## 👨‍💻 Tác giả

**Đỗ Yến Bình**
- Email: binh.vd01500@sinhvien.hoasen.edu.vn
- GitHub: [@DYBInh2k5](https://github.com/DYBInh2k5)

## 🙏 Acknowledgments

- [Express.js](https://expressjs.com/) - Web framework
- [MongoDB](https://www.mongodb.com/) - Database
- [Mongoose](https://mongoosejs.com/) - ODM
- [JWT](https://jwt.io/) - Authentication

---

⭐ **Nếu dự án hữu ích, hãy cho một star!** ⭐