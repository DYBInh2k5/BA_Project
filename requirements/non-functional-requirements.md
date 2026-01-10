# Yêu cầu Phi chức năng

## 1. Hiệu năng (Performance)

### 1.1 Thời gian phản hồi
- **Tạo đơn hàng**: ≤ 3 giây
- **Kiểm tra tồn kho**: ≤ 1 giây  
- **Tìm kiếm sản phẩm**: ≤ 2 giây
- **Tạo báo cáo**: ≤ 5 giây (dữ liệu < 10,000 records)
- **Đăng nhập**: ≤ 2 giây

### 1.2 Throughput
- Hỗ trợ đồng thời **50 người dùng** hoạt động
- Xử lý **1000 giao dịch/giờ** trong giờ cao điểm
- Database chịu được **10,000 records/bảng** mà không giảm hiệu năng

### 1.3 Khả năng mở rộng
- Kiến trúc cho phép scale horizontal
- Database partitioning khi cần thiết
- Load balancing cho web server
- Caching Redis cho dữ liệu thường xuyên truy cập

## 2. Độ tin cậy (Reliability)

### 2.1 Uptime
- **Availability**: ≥ 99.5% (downtime ≤ 36 giờ/năm)
- **MTBF** (Mean Time Between Failures): ≥ 720 giờ
- **MTTR** (Mean Time To Recovery): ≤ 4 giờ

### 2.2 Fault Tolerance
- Tự động retry khi gặp lỗi tạm thời
- Graceful degradation khi một module bị lỗi
- Circuit breaker pattern cho external services
- Rollback tự động khi deploy thất bại

### 2.3 Data Integrity
- ACID compliance cho database transactions
- Checksum validation cho file backup
- Referential integrity constraints
- Audit trail cho mọi thay đổi dữ liệu quan trọng

## 3. Bảo mật (Security)

### 3.1 Authentication & Authorization
- **Multi-factor authentication** cho admin
- **Role-based access control** (RBAC)
- **Session management** với timeout 30 phút
- **Password policy**: tối thiểu 8 ký tự, bao gồm chữ hoa, số, ký tự đặc biệt

### 3.2 Data Protection
- **Encryption at rest**: AES-256 cho database
- **Encryption in transit**: TLS 1.3 cho mọi communication
- **PII masking** trong logs và reports
- **Secure backup** với encryption

### 3.3 Security Monitoring
- **Intrusion detection** system
- **Audit logging** cho mọi thao tác nhạy cảm
- **Vulnerability scanning** định kỳ
- **Penetration testing** 6 tháng/lần

## 4. Khả năng sử dụng (Usability)

### 4.1 User Experience
- **Responsive design** hỗ trợ desktop, tablet, mobile
- **Intuitive interface** - người dùng mới học được trong 2 giờ
- **Keyboard shortcuts** cho các thao tác thường xuyên
- **Multi-language support** (Tiếng Việt, English)

### 4.2 Accessibility
- **WCAG 2.1 AA compliance**
- **Screen reader support**
- **High contrast mode**
- **Font size adjustment**

### 4.3 Error Handling
- **User-friendly error messages** bằng tiếng Việt
- **Input validation** với feedback real-time
- **Undo/Redo** cho các thao tác quan trọng
- **Auto-save** cho forms dài

## 5. Khả năng bảo trì (Maintainability)

### 5.1 Code Quality
- **Code coverage** ≥ 80% cho unit tests
- **Cyclomatic complexity** ≤ 10 cho mỗi function
- **Technical debt ratio** ≤ 5%
- **Code review** bắt buộc cho mọi thay đổi

### 5.2 Documentation
- **API documentation** với OpenAPI/Swagger
- **User manual** chi tiết bằng tiếng Việt
- **System architecture** documentation
- **Deployment guide** step-by-step

### 5.3 Monitoring & Logging
- **Application performance monitoring** (APM)
- **Centralized logging** với ELK stack
- **Health check endpoints**
- **Alerting** cho các metrics quan trọng

## 6. Khả năng tương thích (Compatibility)

### 6.1 Browser Support
- **Chrome** ≥ version 90
- **Firefox** ≥ version 88
- **Safari** ≥ version 14
- **Edge** ≥ version 90

### 6.2 Operating System
- **Windows** 10/11
- **macOS** Big Sur trở lên
- **Linux** Ubuntu 20.04 LTS trở lên

### 6.3 Integration
- **REST API** chuẩn OpenAPI 3.0
- **Webhook support** cho real-time notifications
- **Export/Import** CSV, Excel formats
- **Third-party integrations**: Payment gateways, SMS services

## 7. Hiệu quả (Efficiency)

### 7.1 Resource Usage
- **Memory usage** ≤ 2GB cho web application
- **CPU usage** ≤ 70% trong điều kiện bình thường
- **Disk space**: Database growth ≤ 1GB/tháng cho 1000 giao dịch/ngày
- **Network bandwidth**: ≤ 100KB/request trung bình

### 7.2 Cost Optimization
- **Cloud hosting** cost ≤ $200/tháng cho 50 users
- **Database optimization** để giảm storage cost
- **CDN usage** cho static assets
- **Auto-scaling** để tối ưu chi phí

## 8. Tuân thủ (Compliance)

### 8.1 Legal Requirements
- **Luật Cybersecurity** Việt Nam 2018
- **Nghị định 15/2020** về bảo vệ dữ liệu cá nhân
- **Thông tư 47/2020** về hóa đơn điện tử
- **GDPR compliance** nếu có khách hàng EU

### 8.2 Industry Standards
- **ISO 27001** cho information security
- **PCI DSS** nếu xử lý thẻ tín dụng
- **SOC 2 Type II** cho service providers
- **OWASP Top 10** security guidelines

## 9. Khả năng phục hồi (Recoverability)

### 9.1 Backup Strategy
- **Full backup** hàng tuần
- **Incremental backup** hàng ngày
- **Point-in-time recovery** trong vòng 24 giờ
- **Cross-region backup** cho disaster recovery

### 9.2 Business Continuity
- **RTO** (Recovery Time Objective): ≤ 4 giờ
- **RPO** (Recovery Point Objective): ≤ 1 giờ
- **Disaster recovery plan** được test 6 tháng/lần
- **Hot standby** system cho critical functions

## 10. Metrics và KPIs

### 10.1 Performance Metrics
- Response time percentiles (P50, P95, P99)
- Error rate ≤ 0.1%
- Availability percentage
- User satisfaction score ≥ 4.0/5.0

### 10.2 Business Metrics
- Time to complete a sale ≤ 2 phút
- Inventory accuracy ≥ 99%
- Report generation success rate ≥ 99.5%
- User adoption rate ≥ 90% trong 3 tháng