# Sơ đồ Quy trình Nghiệp vụ

Thư mục này chứa các sơ đồ mô tả luồng xử lý nghiệp vụ chính của hệ thống.

## Danh sách Sơ đồ

### 1. Quy trình Bán hàng
- `sales-process-flow.md` - Luồng tạo đơn hàng từ A-Z
- `payment-process-flow.md` - Quy trình xử lý thanh toán

### 2. Quy trình Quản lý Kho
- `inventory-management-flow.md` - Luồng nhập/xuất kho
- `stock-check-flow.md` - Quy trình kiểm tra tồn kho

### 3. Quy trình Báo cáo
- `reporting-flow.md` - Luồng tạo và xuất báo cáo

### 4. Quy trình Quản trị
- `user-management-flow.md` - Quản lý người dùng và phân quyền
- `backup-recovery-flow.md` - Quy trình backup và phục hồi

## Ký hiệu sử dụng

```
[Bắt đầu] → (Quy trình) → {Điều kiện?} → [Kết thúc]
                              ↓
                         (Xử lý ngoại lệ)
```

- `[ ]` : Điểm bắt đầu/kết thúc
- `( )` : Quy trình xử lý
- `{ }` : Điều kiện kiểm tra
- `→` : Luồng chính
- `↓` : Luồng ngoại lệ