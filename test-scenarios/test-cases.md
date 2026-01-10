# Test Cases - Hệ thống Quản lý Bán hàng

## 1. Test Cases cho Tạo Đơn hàng (REQ-001)

### TC-001: Tạo đơn hàng thành công với 1 sản phẩm
**Mục tiêu**: Kiểm tra luồng tạo đơn hàng cơ bản
**Điều kiện tiên quyết**: 
- Nhân viên đã đăng nhập
- Có sản phẩm "Coca Cola" với tồn kho = 50

**Bước thực hiện**:
1. Chọn "Tạo đơn hàng mới"
2. Tìm kiếm "Coca Cola"
3. Chọn sản phẩm và nhập số lượng = 2
4. Chọn thanh toán tiền mặt
5. Xác nhận đơn hàng

**Kết quả mong đợi**:
- Đơn hàng được tạo thành công
- Tồn kho Coca Cola = 48
- Hóa đơn được in ra
- Thời gian xử lý ≤ 3 giây

### TC-002: Tạo đơn hàng với số lượng vượt quá tồn kho
**Điều kiện tiên quyết**: Sản phẩm "Pepsi" có tồn kho = 5

**Bước thực hiện**:
1. Tạo đơn hàng mới
2. Chọn sản phẩm "Pepsi"
3. Nhập số lượng = 10

**Kết quả mong đợi**:
- Hiển thị thông báo "Không đủ tồn kho. Chỉ còn 5 sản phẩm"
- Đề xuất số lượng tối đa có thể mua
- Không cho phép tiếp tục nếu không điều chỉnh

### TC-003: Áp dụng mã giảm giá hợp lệ
**Điều kiện tiên quyết**: 
- Có mã giảm giá "SALE10" giảm 10%
- Đơn hàng có tổng tiền = 100,000 VND

**Bước thực hiện**:
1. Tạo đơn hàng với tổng tiền 100,000 VND
2. Nhập mã giảm giá "SALE10"
3. Áp dụng mã

**Kết quả mong đợi**:
- Tổng tiền sau giảm = 90,000 VND
- Hiển thị thông tin "Giảm giá: 10,000 VND"

### TC-004: Áp dụng mã giảm giá không hợp lệ
**Bước thực hiện**:
1. Tạo đơn hàng
2. Nhập mã giảm giá "INVALID"
3. Áp dụng mã

**Kết quả mong đợi**:
- Hiển thị thông báo "Mã giảm giá không hợp lệ"
- Tổng tiền không thay đổi
- Cho phép nhập mã khác

## 2. Test Cases cho Kiểm tra Tồn kho (REQ-002)

### TC-005: Kiểm tra tồn kho bằng mã sản phẩm
**Bước thực hiện**:
1. Truy cập module kiểm tra tồn kho
2. Nhập mã sản phẩm "SP001"
3. Nhấn "Tìm kiếm"

**Kết quả mong đợi**:
- Hiển thị thông tin sản phẩm đầy đủ
- Số lượng tồn kho chính xác
- Vị trí trong kho
- Thời gian phản hồi ≤ 1 giây

### TC-006: Tìm kiếm sản phẩm không tồn tại
**Bước thực hiện**:
1. Nhập mã sản phẩm "NOTEXIST"
2. Tìm kiếm

**Kết quả mong đợi**:
- Hiển thị "Không tìm thấy sản phẩm"
- Đề xuất sản phẩm tương tự (nếu có)

### TC-007: Cảnh báo tồn kho thấp
**Điều kiện tiên quyết**: Sản phẩm có tồn kho = 5, mức tối thiểu = 10

**Kết quả mong đợi**:
- Hiển thị cảnh báo màu đỏ "Tồn kho thấp"
- Gợi ý nhập thêm hàng

## 3. Test Cases cho Báo cáo Doanh thu (REQ-003)

### TC-008: Tạo báo cáo doanh thu theo ngày
**Bước thực hiện**:
1. Truy cập module báo cáo
2. Chọn "Báo cáo doanh thu"
3. Chọn ngày: 01/01/2024
4. Xuất báo cáo Excel

**Kết quả mong đợi**:
- File Excel được tải về
- Dữ liệu chính xác theo ngày đã chọn
- Thời gian xử lý ≤ 5 giây

### TC-009: Báo cáo với khoảng thời gian lớn
**Bước thực hiện**:
1. Chọn khoảng thời gian: 01/01/2024 - 31/12/2024
2. Tạo báo cáo

**Kết quả mong đợi**:
- Hệ thống xử lý được dữ liệu lớn
- Không bị timeout
- Hiển thị progress bar khi xử lý

## 4. Test Cases cho Xử lý Thanh toán (REQ-005)

### TC-010: Thanh toán bằng tiền mặt
**Bước thực hiện**:
1. Tạo đơn hàng tổng tiền 50,000 VND
2. Chọn "Thanh toán tiền mặt"
3. Nhập số tiền khách đưa: 100,000 VND
4. Xác nhận thanh toán

**Kết quả mong đợi**:
- Tính tiền thừa = 50,000 VND
- Giao dịch được ghi nhận
- In hóa đơn thành công

### TC-011: Thanh toán bằng thẻ
**Bước thực hiện**:
1. Chọn "Thanh toán thẻ"
2. Quẹt thẻ trên POS
3. Nhập PIN
4. Xác nhận giao dịch

**Kết quả mong đợi**:
- Kết nối POS thành công
- Giao dịch được xử lý
- Nhận được confirmation từ ngân hàng

### TC-012: Xử lý lỗi thanh toán thẻ
**Điều kiện**: Mô phỏng lỗi kết nối POS

**Kết quả mong đợi**:
- Hiển thị thông báo lỗi rõ ràng
- Đề xuất phương thức thanh toán khác
- Đơn hàng được giữ lại để xử lý sau

## 5. Performance Test Cases

### TC-013: Load test với 50 users đồng thời
**Mục tiêu**: Kiểm tra hiệu năng hệ thống
**Kịch bản**: 50 users cùng tạo đơn hàng trong 1 phút

**Kết quả mong đợi**:
- Response time trung bình ≤ 3 giây
- Không có lỗi timeout
- CPU usage ≤ 70%
- Memory usage ≤ 2GB

### TC-014: Stress test database
**Kịch bản**: Tạo 1000 đơn hàng liên tục

**Kết quả mong đợi**:
- Database không bị crash
- Dữ liệu được lưu chính xác
- Backup tự động hoạt động

## 6. Security Test Cases

### TC-015: Test SQL Injection
**Bước thực hiện**:
1. Trong ô tìm kiếm sản phẩm, nhập: `'; DROP TABLE products; --`
2. Thực hiện tìm kiếm

**Kết quả mong đợi**:
- Input được sanitize
- Không có lỗi SQL
- Bảng products không bị xóa

### TC-016: Test Session Timeout
**Bước thực hiện**:
1. Đăng nhập hệ thống
2. Để idle 30 phút
3. Thực hiện thao tác bất kỳ

**Kết quả mong đợi**:
- Session tự động hết hạn
- Chuyển hướng về trang đăng nhập
- Yêu cầu đăng nhập lại

## 7. Integration Test Cases

### TC-017: Test tích hợp với POS machine
**Kịch bản**: Thanh toán thẻ qua POS

**Kết quả mong đợi**:
- Kết nối POS thành công
- Dữ liệu giao dịch đồng bộ
- Xử lý timeout gracefully

### TC-018: Test backup tự động
**Kịch bản**: Chạy backup lúc 2:00 AM

**Kết quả mong đợi**:
- Backup file được tạo
- Dữ liệu đầy đủ và chính xác
- File được mã hóa
- Notification gửi đến admin

## Test Data Setup

### Sản phẩm mẫu:
```
SP001 | Coca Cola 330ml | Giá: 15,000 | Tồn kho: 50
SP002 | Pepsi 330ml     | Giá: 14,000 | Tồn kho: 5  
SP003 | Bánh mì         | Giá: 20,000 | Tồn kho: 100
SP004 | Nước suối       | Giá: 8,000  | Tồn kho: 200
```

### Users mẫu:
```
admin    | Admin      | Toàn quyền
manager1 | Manager    | Báo cáo, quản lý
cashier1 | Nhân viên  | Bán hàng
warehouse1| Kho      | Quản lý kho
```

### Mã giảm giá mẫu:
```
SALE10   | Giảm 10%     | Áp dụng tất cả sản phẩm
NEWBIE   | Giảm 20,000  | Khách hàng mới
VIP50    | Giảm 50%     | Khách VIP, đơn > 500,000
```