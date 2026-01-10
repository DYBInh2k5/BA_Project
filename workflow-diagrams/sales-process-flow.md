# Sơ đồ Quy trình Bán hàng

## Luồng Tạo Đơn hàng Mới (REQ-001)

```
[Bắt đầu: Khách hàng vào cửa hàng]
                ↓
(Nhân viên đăng nhập hệ thống)
                ↓
{Đăng nhập thành công?} ──No──→ (Hiển thị lỗi) → [Kết thúc]
                ↓ Yes
(Chọn "Tạo đơn hàng mới")
                ↓
(Tìm kiếm sản phẩm theo tên/mã)
                ↓
{Tìm thấy sản phẩm?} ──No──→ (Thông báo không tìm thấy) → (Tìm kiếm lại)
                ↓ Yes                                              ↑
(Chọn sản phẩm và nhập số lượng)                                  │
                ↓                                                  │
(Hệ thống kiểm tra tồn kho)                                       │
                ↓                                                  │
{Đủ tồn kho?} ──No──→ (Thông báo thiếu hàng) ─────────────────────┘
                ↓ Yes              ↓
(Thêm sản phẩm vào giỏ hàng)    (Đề xuất số lượng có sẵn)
                ↓
{Thêm sản phẩm khác?} ──Yes──→ (Quay lại tìm kiếm sản phẩm)
                ↓ No
(Nhập thông tin khách hàng - tùy chọn)
                ↓
(Áp dụng mã giảm giá - nếu có)
                ↓
{Mã giảm giá hợp lệ?} ──No──→ (Thông báo mã không hợp lệ)
                ↓ Yes                        ↓
(Tính tổng tiền sau giảm giá)              (Bỏ qua mã giảm giá)
                ↓                            ↓
(Hiển thị tổng tiền cần thanh toán) ←───────┘
                ↓
(Chọn phương thức thanh toán)
                ↓
{Thanh toán thành công?} ──No──→ (Xử lý lỗi thanh toán) → (Thử lại)
                ↓ Yes                                           ↑
(Lưu đơn hàng vào database)                                   │
                ↓                                              │
(Cập nhật tồn kho)                                            │
                ↓                                              │
(Tạo hóa đơn)                                                 │
                ↓                                              │
{In hóa đơn thành công?} ──No──→ (Lưu để in lại sau) ────────┘
                ↓ Yes
(Giao hóa đơn cho khách hàng)
                ↓
[Kết thúc: Hoàn thành giao dịch]
```

## Chi tiết Xử lý Ngoại lệ

### 1. Lỗi Đăng nhập
```
(Nhập sai thông tin) → (Hiển thị thông báo lỗi) → (Cho phép nhập lại)
                                ↓
{Nhập sai > 3 lần?} ──Yes──→ (Khóa tài khoản tạm thời) → [Liên hệ Admin]
                ↓ No
(Quay lại màn hình đăng nhập)
```

### 2. Xử lý Thiếu Tồn kho
```
(Kiểm tra tồn kho) → {Số lượng yêu cầu > Tồn kho?}
                                ↓ Yes
(Hiển thị số lượng có sẵn) → {Khách đồng ý số lượng mới?}
                                ↓ Yes              ↓ No
(Cập nhật số lượng trong giỏ) → (Bỏ sản phẩm) → (Tiếp tục với sản phẩm khác)
```

### 3. Xử lý Lỗi Thanh toán
```
(Thanh toán thất bại) → (Hiển thị mã lỗi và mô tả)
                                ↓
{Loại lỗi?} → [Lỗi thẻ] → (Đề xuất thử thẻ khác hoặc tiền mặt)
        ↓
    [Lỗi mạng] → (Thử kết nối lại) → {Thành công?} ──No──→ (Chuyển sang offline mode)
        ↓                                ↓ Yes
    [Lỗi hệ thống] → (Ghi log lỗi) → (Liên hệ IT support)
```

## Thời gian Xử lý Dự kiến

| Bước | Thời gian trung bình | Thời gian tối đa |
|------|---------------------|------------------|
| Đăng nhập | 10 giây | 30 giây |
| Tìm kiếm sản phẩm | 5 giây | 15 giây |
| Kiểm tra tồn kho | 1 giây | 3 giây |
| Tính tổng tiền | 2 giây | 5 giây |
| Xử lý thanh toán | 10 giây | 30 giây |
| In hóa đơn | 5 giây | 15 giây |
| **Tổng thời gian** | **33 giây** | **98 giây** |

## Điểm Kiểm soát Chất lượng

### Validation Points:
1. **Đăng nhập**: Kiểm tra credentials và quyền truy cập
2. **Tồn kho**: Đảm bảo số lượng chính xác real-time
3. **Giá cả**: Validation giá bán và mã giảm giá
4. **Thanh toán**: Xác thực giao dịch và bảo mật
5. **Hóa đơn**: Đảm bảo thông tin chính xác và đầy đủ

### Audit Trail:
- Log mọi thao tác của nhân viên
- Timestamp cho từng bước
- Lưu trữ thông tin giao dịch
- Backup dữ liệu tự động