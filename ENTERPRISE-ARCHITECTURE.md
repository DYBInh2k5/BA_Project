# 🏢 Enterprise Architecture & Business Analysis — Ledger & Till ERP

## 1. Tổng quan Kiến trúc Doanh nghiệp
Hệ thống được thiết kế theo mô hình **Enterprise Retail ERP & Omnichannel POS** gồm **15 phân hệ nghiệp vụ** liên kết chặt chẽ trên một cơ sở dữ liệu MongoDB Atlas tập trung:

1. **Operations (Vận hành bán hàng):** Dashboard điều hành, Quản lý Ca thu ngân (POS Shifts), Máy bán hàng đa hóa đơn (Multi-tab POS), Quản lý Đơn hàng & Hoàn tiền.
2. **Supply Chain & Inventory (Chuỗi cung ứng & Kho vận):** Đơn đặt hàng nhà cung cấp (Purchase Orders), Danh mục Sản phẩm & Hình ảnh, Kiểm soát Tồn kho & Kiểm kê, Quản lý Nhà cung cấp.
3. **CRM & Growth (Khách hàng & Tăng trưởng):** Hồ sơ Khách hàng 360 & Hạng thành viên Loyalty, Chiến dịch Khuyến mãi.
4. **Finance & Governance (Tài chính & Quản trị):** Quản lý Chi phí vận hành & Báo cáo Lãi/Lỗ (P&L), Báo cáo doanh thu & Xuất Excel/PDF, Phân quyền RBAC, Cài đặt cửa hàng, Nhật ký kiểm toán (Audit Log).

---

## 2. Phân tích Quy trình Nghiệp vụ Chuẩn Doanh nghiệp (E2E Flows)

### Quy trình 1: Chuỗi cung ứng — Mua hàng & Nhập kho (Procure-to-Pay)
1. Bộ phận kho phát hiện tồn kho dưới ngưỡng (`minStockLevel`) hoặc lập kế hoạch nhập hàng.
2. Tạo **Đơn đặt hàng (Purchase Order - PO)** chọn Nhà cung cấp + danh sách sản phẩm + giá nhập dự kiến (`status: ordered`).
3. Khi hàng về kho, thủ kho thực hiện **Nhận hàng (Goods Receipt)**:
   - Cộng `currentStock` của từng sản phẩm.
   - Tự động tính lại **Giá vốn bình quân gia quyền (Weighted Average Cost)**:
     $$\text{New Cost} = \frac{(\text{Old Stock} \times \text{Old Cost}) + (\text{Received Qty} \times \text{Unit Cost})}{\text{Old Stock} + \text{Received Qty}}$$
   - Ghi nhận vào sổ cái kho (`InventoryMovement` loại `in` kèm mã tham chiếu `PO-...`).

### Quy trình 2: Vận hành Ca thu ngân & Bán hàng tại quầy (Order-to-Cash)
1. **Mở ca (Open Shift):** Thu ngân khai báo tiền đầu ca (`openingCash`) trước khi bắt đầu bán.
2. **Bán hàng (POS):**
   - Hỗ trợ nhiều hóa đơn chờ cùng lúc (`Đơn #1`, `Đơn #2`...).
   - Quét barcode / tìm SKU, áp dụng mã khuyến mãi, chọn khách hàng thành viên.
   - Thanh toán đa phương thức: Tiền mặt (kèm tiền khách đưa & tiền thối), Chuyển khoản QR, Ví điện tử, Thẻ POS, hoặc **Stripe Checkout**.
   - Xuất hóa đơn nhiệt chuẩn K80 (`window.print()`).
3. **Đóng ca (Close Shift):** Hệ thống tổng hợp doanh thu tiền mặt trong ca (`expectedCash = openingCash + cashSales`), thu ngân nhập tiền thực đếm (`actualCash`), tự động tính chênh lệch (`variance`) và lưu **Z-Report**.

### Quy trình 3: Tài chính & Báo cáo Lãi/Lỗ (Record-to-Report / P&L)
- **Doanh thu thuần (Net Revenue):** Tổng tiền hàng đã hoàn thành trừ giảm giá.
- **Giá vốn hàng bán (COGS):** Tổng `quantity * costPrice` của các sản phẩm đã bán.
- **Lợi nhuận gộp (Gross Profit):** `Net Revenue - COGS`.
- **Chi phí vận hành (OPEX):** Tổng các phiếu chi (`Expense`: mặt bằng, điện nước, lương, marketing...).
- **Lợi nhuận ròng (Net Profit):** `Gross Profit - OPEX`.

---

## 3. Ma trận Phân quyền (RBAC)
| Vai trò | POS & Đơn hàng | Ca làm việc | Nhập hàng (PO) & Kho | Sản phẩm & NCC | Tài chính & P&L | Nhân sự & Cài đặt |
|---|---|---|---|---|---|---|
| **Admin** | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền |
| **Manager** | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền | Xem & Duyệt chi | Xem nhân sự |
| **Cashier** | Tạo & Thanh toán | Mở & Đóng ca | Xem tồn kho | Xem sản phẩm | Không | Không |
| **Warehouse** | Xem đơn | Không | Tạo PO & Nhập/Xuất | Quản lý SP & NCC | Không | Không |
