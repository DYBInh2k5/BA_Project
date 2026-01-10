# Yêu cầu Chức năng Chi tiết

## Module 1: Quản lý Bán hàng

### 1.1 Tạo đơn hàng (REQ-001)
**Mô tả**: Nhân viên bán hàng tạo đơn hàng mới cho khách hàng

**Luồng chính**:
1. Nhân viên đăng nhập hệ thống
2. Chọn "Tạo đơn hàng mới"
3. Tìm kiếm và chọn sản phẩm
4. Nhập số lượng mong muốn
5. Hệ thống kiểm tra tồn kho tự động
6. Áp dụng mã giảm giá (nếu có)
7. Hệ thống tính tổng tiền
8. Chọn phương thức thanh toán
9. Xác nhận đơn hàng
10. In hóa đơn

**Luồng ngoại lệ**:
- Không đủ tồn kho: Hiển thị thông báo và đề xuất số lượng có sẵn
- Mã giảm giá không hợp lệ: Thông báo lỗi và cho phép nhập lại
- Lỗi máy in: Lưu đơn hàng và cho phép in lại

**Điều kiện tiên quyết**:
- Nhân viên đã đăng nhập
- Có ít nhất 1 sản phẩm trong kho
- Hệ thống thanh toán hoạt động

**Điều kiện sau**:
- Đơn hàng được lưu vào database
- Tồn kho được cập nhật
- Hóa đơn được in ra

### 1.2 Xử lý thanh toán (REQ-005)
**Mô tả**: Xử lý các phương thức thanh toán khác nhau

**Phương thức hỗ trợ**:
- Tiền mặt
- Thẻ tín dụng/ghi nợ
- Chuyển khoản
- Ví điện tử

**Validation**:
- Kiểm tra số tiền thanh toán
- Xác thực thông tin thẻ
- Kiểm tra kết nối POS

## Module 2: Quản lý Kho hàng

### 2.1 Kiểm tra tồn kho (REQ-002)
**Input**: Mã sản phẩm hoặc tên sản phẩm
**Output**: 
- Số lượng tồn kho hiện tại
- Vị trí trong kho
- Lịch sử nhập/xuất gần nhất
- Cảnh báo nếu dưới mức tối thiểu

### 2.2 Nhập hàng (REQ-007)
**Quy trình**:
1. Tạo phiếu nhập kho
2. Quét mã vạch sản phẩm
3. Nhập thông tin: số lượng, giá nhập, nhà cung cấp
4. Kiểm tra chất lượng hàng hóa
5. Cập nhật vị trí lưu kho
6. Xác nhận và lưu phiếu nhập

### 2.3 Xuất hàng (REQ-008)
**Trigger**: Khi có đơn hàng được xác nhận
**Quy trình**:
1. Nhận thông báo xuất hàng
2. Kiểm tra tồn kho
3. Chuẩn bị hàng theo nguyên tắc FIFO
4. Quét mã xác nhận xuất
5. Cập nhật tồn kho
6. Thông báo hoàn thành

## Module 3: Quản lý Sản phẩm

### 3.1 CRUD Sản phẩm (REQ-004)
**Thông tin sản phẩm**:
- Mã sản phẩm (unique)
- Tên sản phẩm
- Mô tả chi tiết
- Giá bán
- Giá vốn
- Danh mục
- Hình ảnh
- Đơn vị tính
- Mức tồn kho tối thiểu

**Validation**:
- Mã sản phẩm không trùng lặp
- Giá bán > 0
- Hình ảnh đúng định dạng (JPG, PNG)
- Kích thước file ≤ 2MB

## Module 4: Báo cáo và Thống kê

### 4.1 Báo cáo doanh thu (REQ-003)
**Loại báo cáo**:
- Doanh thu theo ngày/tuần/tháng/năm
- Doanh thu theo sản phẩm
- Doanh thu theo nhân viên
- Top sản phẩm bán chạy
- Báo cáo tồn kho

**Định dạng xuất**:
- Excel (.xlsx)
- PDF
- CSV

**Bộ lọc**:
- Khoảng thời gian
- Sản phẩm cụ thể
- Nhân viên
- Danh mục sản phẩm

## Module 5: Quản lý Khách hàng

### 5.1 Profile khách hàng (REQ-006)
**Thông tin cơ bản**:
- Họ tên
- Số điện thoại
- Email
- Địa chỉ
- Ngày sinh
- Giới tính

**Thông tin giao dịch**:
- Lịch sử mua hàng
- Tổng chi tiêu
- Điểm tích lũy
- Hạng thành viên

### 5.2 Chương trình khuyến mãi (REQ-009)
**Loại khuyến mãi**:
- Giảm giá theo phần trăm
- Giảm giá cố định
- Mua X tặng Y
- Tích điểm đổi quà

**Điều kiện áp dụng**:
- Thời gian hiệu lực
- Số lượng sử dụng tối đa
- Giá trị đơn hàng tối thiểu
- Sản phẩm áp dụng

## Module 6: Quản trị Hệ thống

### 6.1 Quản lý người dùng
**Vai trò hệ thống**:
- Admin: Toàn quyền
- Manager: Quản lý, báo cáo
- Cashier: Bán hàng, thanh toán
- Warehouse: Quản lý kho

**Phân quyền**:
- Tạo/sửa/xóa người dùng
- Phân quyền theo module
- Reset mật khẩu
- Khóa/mở khóa tài khoản

### 6.2 Backup và bảo mật (REQ-010)
**Backup tự động**:
- Hàng ngày lúc 2:00 AM
- Lưu trữ 30 ngày
- Mã hóa AES-256
- Kiểm tra tính toàn vẹn

**Bảo mật**:
- Mã hóa mật khẩu bcrypt
- Session timeout 30 phút
- Audit log mọi thao tác
- Firewall và SSL/TLS