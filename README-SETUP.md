# Hướng dẫn Cài đặt và Chạy Hệ thống Quản lý Bán hàng

## 📋 Yêu cầu Hệ thống

### Phần mềm cần thiết:
- **Node.js** >= 16.0.0
- **MongoDB** >= 4.4
- **npm** hoặc **yarn**

### Hệ điều hành hỗ trợ:
- Windows 10/11
- macOS Big Sur trở lên  
- Linux Ubuntu 20.04 LTS trở lên

## 🚀 Cài đặt

### 1. Clone Repository
```bash
git clone <repository-url>
cd sales-management-system
```

### 2. Cài đặt Dependencies
```bash
npm install
```

### 3. Cấu hình Environment Variables
```bash
# Copy file .env.example thành .env
cp .env.example .env

# Chỉnh sửa file .env với thông tin của bạn
```

**Cấu hình .env quan trọng:**
```env
# Database
MONGODB_URI=mongodb://localhost:27017/sales_management

# JWT Secret (thay đổi trong production)
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production

# Server
PORT=5000
NODE_ENV=development

# Client URL
CLIENT_URL=http://localhost:3000
```

### 4. Tạo thư mục Upload
```bash
mkdir -p uploads/products
```

### 5. Khởi động MongoDB
```bash
# Windows (nếu cài MongoDB service)
net start MongoDB

# macOS (với Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

## 🏃‍♂️ Chạy Ứng dụng

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

### Chạy Tests
```bash
npm test
```

## 📊 Kiểm tra Kết nối

### 1. Health Check
```bash
curl http://localhost:5000/api/health
```

**Response mong đợi:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-10T10:00:00.000Z",
  "uptime": 123.456,
  "environment": "development"
}
```

### 2. Kiểm tra Database
- Mở MongoDB Compass hoặc mongo shell
- Kết nối đến `mongodb://localhost:27017`
- Kiểm tra database `sales_management` đã được tạo

## 👤 Tạo User Admin Đầu tiên

### Sử dụng API:
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "admin123",
    "fullName": "System Administrator",
    "role": "admin",
    "phone": "0123456789"
  }'
```

### Hoặc sử dụng MongoDB Shell:
```javascript
use sales_management

db.users.insertOne({
  username: "admin",
  email: "admin@example.com",
  password: "$2a$12$hash_password_here", // Cần hash trước
  fullName: "System Administrator",
  role: "admin",
  phone: "0123456789",
  isActive: true,
  permissions: [
    { module: "sales", actions: ["create", "read", "update", "delete"] },
    { module: "inventory", actions: ["create", "read", "update", "delete"] },
    { module: "products", actions: ["create", "read", "update", "delete"] },
    { module: "customers", actions: ["create", "read", "update", "delete"] },
    { module: "reports", actions: ["create", "read", "update", "delete"] },
    { module: "users", actions: ["create", "read", "update", "delete"] },
    { module: "promotions", actions: ["create", "read", "update", "delete"] }
  ],
  createdAt: new Date(),
  updatedAt: new Date()
})
```

## 🔧 Cấu hình Nâng cao

### 1. SSL/HTTPS (Production)
```env
# Thêm vào .env
SSL_KEY_PATH=/path/to/private-key.pem
SSL_CERT_PATH=/path/to/certificate.pem
```

### 2. Email Configuration
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### 3. File Upload Limits
```env
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_PATH=./uploads
```

### 4. Security Settings
```env
SESSION_TIMEOUT=1800000     # 30 minutes
MAX_LOGIN_ATTEMPTS=3
LOCKOUT_TIME=900000         # 15 minutes
```

## 📁 Cấu trúc API Endpoints

### Authentication
- `POST /api/auth/register` - Đăng ký
- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/logout` - Đăng xuất
- `GET /api/auth/me` - Thông tin user hiện tại

### Products
- `GET /api/products` - Danh sách sản phẩm
- `POST /api/products` - Tạo sản phẩm mới
- `PUT /api/products/:id` - Cập nhật sản phẩm
- `DELETE /api/products/:id` - Xóa sản phẩm

### Orders
- `GET /api/orders` - Danh sách đơn hàng
- `POST /api/orders` - Tạo đơn hàng mới
- `PUT /api/orders/:id/confirm` - Xác nhận đơn hàng

### Customers
- `GET /api/customers` - Danh sách khách hàng
- `POST /api/customers` - Tạo khách hàng mới
- `PUT /api/customers/:id` - Cập nhật khách hàng

### Inventory
- `GET /api/inventory` - Tổng quan tồn kho
- `POST /api/inventory/stock-in` - Nhập kho
- `POST /api/inventory/stock-out` - Xuất kho

### Reports
- `GET /api/reports/sales` - Báo cáo doanh thu
- `GET /api/reports/inventory` - Báo cáo tồn kho
- `GET /api/reports/dashboard` - Dashboard tổng quan

## 🧪 Test API với Sample Data

### 1. Tạo sản phẩm mẫu:
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "code": "SP001",
    "name": "Coca Cola 330ml",
    "category": "beverage",
    "unit": "bottle",
    "costPrice": 12000,
    "sellingPrice": 15000,
    "currentStock": 100,
    "minStockLevel": 10
  }'
```

### 2. Tạo khách hàng mẫu:
```bash
curl -X POST http://localhost:5000/api/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "firstName": "Nguyễn",
    "lastName": "Văn A",
    "phone": "0123456789",
    "email": "nguyenvana@example.com"
  }'
```

## 🐛 Troubleshooting

### Lỗi thường gặp:

#### 1. MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Giải pháp:** Kiểm tra MongoDB đã chạy chưa

#### 2. Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Giải pháp:** Thay đổi PORT trong .env hoặc kill process đang dùng port 5000

#### 3. JWT Secret Missing
```
Error: JWT_SECRET is required
```
**Giải pháp:** Thêm JWT_SECRET vào file .env

#### 4. Permission Denied (Upload)
```
Error: EACCES: permission denied, mkdir 'uploads'
```
**Giải pháp:** 
```bash
sudo chmod 755 uploads/
sudo chown $USER:$USER uploads/
```

### Logs và Debug:
```bash
# Xem logs chi tiết
DEBUG=* npm run dev

# Chỉ xem logs của app
DEBUG=app:* npm run dev
```

## 📈 Performance Monitoring

### 1. Kiểm tra Memory Usage:
```bash
node --inspect server.js
```

### 2. Database Performance:
```javascript
// MongoDB Shell
db.setProfilingLevel(2)
db.system.profile.find().limit(5).sort({ts:-1}).pretty()
```

### 3. API Response Time:
- Sử dụng tools như Postman hoặc curl với `-w` flag
- Monitor qua `/api/health` endpoint

## 🔒 Security Checklist

- [ ] Thay đổi JWT_SECRET trong production
- [ ] Cấu hình CORS đúng domain
- [ ] Enable HTTPS trong production  
- [ ] Cấu hình rate limiting
- [ ] Backup database định kỳ
- [ ] Update dependencies thường xuyên

## 📞 Hỗ trợ

Nếu gặp vấn đề, vui lòng:
1. Kiểm tra logs trong console
2. Xem file README.md và documentation
3. Tạo issue trên repository
4. Liên hệ team phát triển

---

**Chúc bạn triển khai thành công! 🎉**