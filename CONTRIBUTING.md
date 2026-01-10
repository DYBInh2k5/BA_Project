# Contributing to Sales Management System

Chúng tôi rất hoan nghênh mọi đóng góp cho dự án! Dưới đây là hướng dẫn chi tiết để bạn có thể tham gia phát triển.

## 🚀 Bắt đầu

### 1. Fork Repository
- Fork repository này về GitHub account của bạn
- Clone fork về máy local:
```bash
git clone https://github.com/YOUR_USERNAME/BA_Project.git
cd BA_Project
```

### 2. Cài đặt Development Environment
```bash
npm install
cp .env.example .env
# Chỉnh sửa .env với thông tin của bạn
mkdir -p uploads/products
```

### 3. Chạy Tests
```bash
npm test
npm run dev
```

## 📝 Quy trình Đóng góp

### 1. Tạo Branch mới
```bash
git checkout -b feature/ten-tinh-nang-moi
# hoặc
git checkout -b bugfix/sua-loi-xyz
```

### 2. Coding Standards

#### JavaScript/Node.js
- Sử dụng ES6+ syntax
- Tuân thủ ESLint rules
- Viết comments bằng tiếng Việt cho business logic
- Sử dụng async/await thay vì callbacks

#### API Design
- RESTful API conventions
- Consistent error handling
- Input validation cho tất cả endpoints
- Proper HTTP status codes

#### Database
- Mongoose schema validation
- Proper indexing
- Data relationships
- Migration scripts khi cần

### 3. Commit Messages
Sử dụng format sau:
```
type(scope): description

feat(auth): thêm tính năng reset password
fix(orders): sửa lỗi tính tổng tiền
docs(readme): cập nhật hướng dẫn cài đặt
test(products): thêm test cases cho API products
```

Types:
- `feat`: Tính năng mới
- `fix`: Sửa lỗi
- `docs`: Documentation
- `test`: Tests
- `refactor`: Refactoring code
- `style`: Code formatting
- `chore`: Maintenance tasks

### 4. Pull Request

#### Trước khi tạo PR:
- [ ] Code đã được test kỹ lưỡng
- [ ] Tất cả tests pass
- [ ] Code tuân thủ coding standards
- [ ] Documentation đã được cập nhật
- [ ] CHANGELOG.md đã được cập nhật

#### PR Template:
```markdown
## Mô tả
Mô tả ngắn gọn về thay đổi

## Loại thay đổi
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Test Cases
- [ ] Unit tests
- [ ] Integration tests
- [ ] Manual testing

## Screenshots (nếu có)
Thêm screenshots nếu có thay đổi UI

## Checklist
- [ ] Code đã được review
- [ ] Tests pass
- [ ] Documentation updated
```

## 🐛 Báo cáo Lỗi

### Bug Report Template
```markdown
**Mô tả lỗi**
Mô tả rõ ràng và ngắn gọn về lỗi

**Các bước tái tạo**
1. Đi đến '...'
2. Click vào '....'
3. Scroll down to '....'
4. Thấy lỗi

**Kết quả mong đợi**
Mô tả những gì bạn mong đợi sẽ xảy ra

**Screenshots**
Nếu có thể, thêm screenshots để giải thích vấn đề

**Environment:**
- OS: [e.g. Windows 10]
- Node.js version: [e.g. 16.14.0]
- MongoDB version: [e.g. 4.4.6]
```

## 💡 Đề xuất Tính năng

### Feature Request Template
```markdown
**Mô tả tính năng**
Mô tả rõ ràng và ngắn gọn về tính năng bạn muốn

**Vấn đề hiện tại**
Mô tả vấn đề mà tính năng này sẽ giải quyết

**Giải pháp đề xuất**
Mô tả giải pháp bạn muốn

**Giải pháp thay thế**
Mô tả các giải pháp thay thế khác bạn đã xem xét

**Thông tin bổ sung**
Thêm bất kỳ thông tin nào khác về feature request
```

## 🧪 Testing Guidelines

### Unit Tests
- Test tất cả business logic
- Mock external dependencies
- Test edge cases và error scenarios

### Integration Tests
- Test API endpoints
- Test database operations
- Test authentication flows

### Manual Testing
- Test trên nhiều browsers
- Test responsive design
- Test performance

## 📚 Documentation

### Code Documentation
- JSDoc comments cho functions
- README files cho modules
- API documentation với examples

### User Documentation
- Setup guides
- User manuals
- Troubleshooting guides

## 🏷️ Release Process

### Version Numbering
Sử dụng Semantic Versioning (SemVer):
- `MAJOR.MINOR.PATCH`
- MAJOR: Breaking changes
- MINOR: New features (backward compatible)
- PATCH: Bug fixes

### Release Checklist
- [ ] All tests pass
- [ ] Documentation updated
- [ ] CHANGELOG.md updated
- [ ] Version bumped
- [ ] Git tag created
- [ ] Release notes written

## 🤝 Code of Conduct

### Cam kết của chúng tôi
- Tôn trọng mọi người tham gia
- Chấp nhận feedback constructive
- Tập trung vào điều tốt nhất cho cộng đồng
- Thể hiện sự đồng cảm với các thành viên khác

### Hành vi được khuyến khích
- Sử dụng ngôn ngữ chào đón và inclusive
- Tôn trọng quan điểm và kinh nghiệm khác nhau
- Chấp nhận criticism constructive một cách graceful
- Tập trung vào điều tốt nhất cho cộng đồng

## 📞 Liên hệ

- Email: binh.vd01500@sinhvien.hoasen.edu.vn
- GitHub Issues: [Create an issue](https://github.com/DYBInh2k5/BA_Project/issues)

Cảm ơn bạn đã đóng góp cho dự án! 🎉