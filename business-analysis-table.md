# Bảng Phân tích Nghiệp vụ - Hệ thống Quản lý Bán hàng

## 1. Định hướng và Mục tiêu

### Vấn đề cần giải quyết:
- Sai sót trong tính tiền thủ công
- Khó kiểm soát tồn kho chính xác
- Thiếu báo cáo doanh thu tự động
- Quy trình bán hàng chưa được tối ưu

### Mục tiêu chính:
- Tự động hóa quy trình bán hàng
- Quản lý kho hàng real-time
- Tạo báo cáo doanh thu tự động
- Giảm thiểu sai sót và tăng hiệu quả

---

## 2. Bảng Phân tích Nghiệp vụ Chi tiết

| Mã YC | Mô tả Nghiệp vụ | Vai trò | Luồng Xử lý | Kết quả Mong đợi | Ghi chú/Ràng buộc | Độ Ưu tiên |
|-------|-----------------|---------|-------------|------------------|-------------------|------------|
| **REQ-001** | **Tạo đơn hàng mới** | Nhân viên bán hàng | 1. Đăng nhập hệ thống<br>2. Chọn sản phẩm từ danh sách<br>3. Nhập số lượng<br>4. Kiểm tra tồn kho tự động<br>5. Áp dụng mã giảm giá (nếu có)<br>6. Tính tổng tiền<br>7. Chọn phương thức thanh toán<br>8. Xác nhận và in hóa đơn | - Đơn hàng được lưu vào DB<br>- Hóa đơn được in ra<br>- Tồn kho được cập nhật<br>- Gửi thông báo đến kho | - Kiểm tra tồn kho trước khi cho phép tạo đơn<br>- Thời gian xử lý ≤ 3 giây<br>- Backup dữ liệu tự động | **Must Have** |
| **REQ-002** | **Kiểm tra tồn kho** | Nhân viên kho | 1. Đăng nhập với quyền kho<br>2. Nhập mã sản phẩm hoặc tên<br>3. Hệ thống truy vấn DB<br>4. Hiển thị thông tin chi tiết<br>5. Cảnh báo nếu dưới mức tối thiểu | - Hiển thị số lượng tồn kho chính xác<br>- Thông tin vị trí kho<br>- Lịch sử nhập/xuất gần nhất<br>- Cảnh báo hết hàng | - Cập nhật real-time<br>- Cảnh báo khi tồn kho < 10 sản phẩm<br>- Log mọi thao tác kiểm tra | **Must Have** |
| **REQ-003** | **Báo cáo doanh thu** | Chủ cửa hàng/Quản lý | 1. Đăng nhập với quyền admin<br>2. Chọn loại báo cáo<br>3. Chọn khoảng thời gian<br>4. Chọn bộ lọc (sản phẩm, nhân viên)<br>5. Hệ thống tổng hợp dữ liệu<br>6. Xuất file báo cáo | - File Excel/PDF được tải về<br>- Biểu đồ trực quan<br>- Thống kê chi tiết theo từng tiêu chí<br>- Email báo cáo tự động | - Thời gian xử lý ≤ 5 giây<br>- Hỗ trợ nhiều định dạng xuất<br>- Lưu lịch sử báo cáo | **Should Have** |
| **REQ-004** | **Quản lý sản phẩm** | Nhân viên kho | 1. Truy cập module quản lý sản phẩm<br>2. Thêm/sửa/xóa sản phẩm<br>3. Cập nhật giá, mô tả<br>4. Upload hình ảnh<br>5. Phân loại sản phẩm<br>6. Lưu thay đổi | - Sản phẩm được cập nhật trong DB<br>- Đồng bộ với hệ thống bán hàng<br>- Thông báo thay đổi giá | - Validate dữ liệu đầu vào<br>- Backup trước khi thay đổi<br>- Phân quyền chỉnh sửa | **Must Have** |
| **REQ-005** | **Xử lý thanh toán** | Nhân viên bán hàng | 1. Nhận thông tin đơn hàng<br>2. Chọn phương thức thanh toán<br>3. Xử lý thanh toán (tiền mặt/thẻ)<br>4. Xác nhận giao dịch<br>5. In hóa đơn<br>6. Cập nhật trạng thái đơn hàng | - Giao dịch được ghi nhận<br>- Hóa đơn VAT hợp lệ<br>- Cập nhật doanh thu<br>- Thông báo thành công | - Kết nối POS machine<br>- Xử lý lỗi thanh toán<br>- Bảo mật thông tin thẻ | **Must Have** |
| **REQ-006** | **Quản lý khách hàng** | Nhân viên bán hàng | 1. Tìm kiếm khách hàng<br>2. Thêm khách hàng mới<br>3. Cập nhật thông tin<br>4. Xem lịch sử mua hàng<br>5. Áp dụng chương trình khuyến mãi | - Profile khách hàng được lưu<br>- Lịch sử giao dịch đầy đủ<br>- Điểm tích lũy được cập nhật<br>- Gợi ý sản phẩm phù hợp | - Bảo mật thông tin cá nhân<br>- GDPR compliance<br>- Tích hợp CRM | **Should Have** |
| **REQ-007** | **Nhập hàng vào kho** | Nhân viên kho | 1. Tạo phiếu nhập kho<br>2. Quét mã vạch sản phẩm<br>3. Nhập số lượng và giá nhập<br>4. Kiểm tra chất lượng<br>5. Cập nhật vị trí lưu kho<br>6. Xác nhận nhập kho | - Tồn kho được cập nhật<br>- Phiếu nhập được lưu<br>- Thông báo cho bộ phận bán hàng<br>- Cập nhật giá vốn | - Validate số lượng nhập<br>- Kiểm tra hạn sử dụng<br>- Tự động tính giá bán | **Must Have** |
| **REQ-008** | **Xuất hàng từ kho** | Nhân viên kho | 1. Nhận yêu cầu xuất hàng<br>2. Kiểm tra tồn kho<br>3. Chuẩn bị hàng theo đơn<br>4. Quét mã xác nhận xuất<br>5. Cập nhật trạng thái đơn hàng<br>6. In phiếu xuất kho | - Hàng được xuất chính xác<br>- Tồn kho được trừ<br>- Đơn hàng chuyển trạng thái<br>- Thông báo hoàn thành | - Kiểm tra kép số lượng<br>- FIFO cho hàng có hạn<br>- Tracking vị trí hàng | **Must Have** |
| **REQ-009** | **Quản lý khuyến mãi** | Chủ cửa hàng | 1. Tạo chương trình khuyến mãi<br>2. Thiết lập điều kiện áp dụng<br>3. Cấu hình mức giảm giá<br>4. Đặt thời gian hiệu lực<br>5. Phân phối mã giảm giá<br>6. Theo dõi hiệu quả | - Chương trình được kích hoạt<br>- Mã giảm giá được tạo<br>- Áp dụng tự động khi bán<br>- Báo cáo hiệu quả khuyến mãi | - Validate điều kiện khuyến mãi<br>- Giới hạn số lần sử dụng<br>- Tránh trùng lặp chương trình | **Could Have** |
| **REQ-010** | **Backup và phục hồi dữ liệu** | Admin hệ thống | 1. Lên lịch backup tự động<br>2. Kiểm tra tính toàn vẹn dữ liệu<br>3. Lưu trữ backup an toàn<br>4. Thực hiện phục hồi khi cần<br>5. Kiểm tra dữ liệu sau phục hồi<br>6. Thông báo trạng thái backup | - Dữ liệu được backup định kỳ<br>- Khôi phục nhanh chóng<br>- Đảm bảo tính toàn vẹn<br>- Log chi tiết quá trình | - Backup hàng ngày<br>- Lưu trữ 30 ngày<br>- Mã hóa dữ liệu backup<br>- Test phục hồi định kỳ | **Must Have** |

---

## 3. Ma trận Ưu tiên (MoSCoW)

### Must Have (Bắt buộc có):
- REQ-001: Tạo đơn hàng mới
- REQ-002: Kiểm tra tồn kho  
- REQ-004: Quản lý sản phẩm
- REQ-005: Xử lý thanh toán
- REQ-007: Nhập hàng vào kho
- REQ-008: Xuất hàng từ kho
- REQ-010: Backup và phục hồi dữ liệu

### Should Have (Nên có):
- REQ-003: Báo cáo doanh thu
- REQ-006: Quản lý khách hàng

### Could Have (Có thể có):
- REQ-009: Quản lý khuyến mãi

### Won't Have (Không có trong phiên bản này):
- Tích hợp với hệ thống ERP bên ngoài
- Mobile app cho khách hàng
- AI recommendation engine

---

## 4. Các Trường hợp Ngoại lệ (Exception Cases)

### Lỗi hệ thống:
- Mất kết nối internet: Chuyển sang chế độ offline, đồng bộ khi có mạng
- Lỗi database: Hiển thị thông báo lỗi, ghi log, thử kết nối lại
- Lỗi máy in: Lưu hóa đơn, cho phép in lại sau

### Lỗi nghiệp vụ:
- Không đủ tồn kho: Thông báo và đề xuất sản phẩm thay thế
- Mã giảm giá không hợp lệ: Hiển thị lý do và gợi ý mã khác
- Thanh toán thất bại: Cho phép thử lại hoặc chọn phương thức khác

### Lỗi người dùng:
- Nhập sai định dạng: Validation và hướng dẫn nhập đúng
- Quên mật khẩu: Cơ chế reset password an toàn
- Truy cập không có quyền: Thông báo và chuyển hướng

---

## 5. Yêu cầu Phi chức năng

### Hiệu năng:
- Thời gian phản hồi ≤ 3 giây cho mọi thao tác
- Hỗ trợ đồng thời 50 người dùng
- Uptime ≥ 99.5%

### Bảo mật:
- Mã hóa dữ liệu nhạy cảm
- Phân quyền theo vai trò
- Audit log đầy đủ
- Backup mã hóa

### Khả năng mở rộng:
- Kiến trúc modular
- API chuẩn REST
- Database có thể scale
- Tích hợp dễ dàng với hệ thống khác