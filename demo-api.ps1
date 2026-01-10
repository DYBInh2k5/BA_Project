# Demo API cho Hệ thống Quản lý Bán hàng
Write-Host "🚀 DEMO HỆ THỐNG QUẢN LÝ BÁN HÀNG" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green

# 1. Đăng nhập Admin
Write-Host "`n1. 🔐 Đăng nhập Admin..." -ForegroundColor Yellow
$loginBody = @{username="admin"; password="admin123"} | ConvertTo-Json
$loginResponse = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/login" -Method POST -Body $loginBody -ContentType "application/json"
$token = $loginResponse.data.token
$headers = @{Authorization="Bearer $token"}
Write-Host "✅ Đăng nhập thành công! User: $($loginResponse.data.user.fullName)" -ForegroundColor Green

# 2. Tạo sản phẩm mẫu
Write-Host "`n2. 📦 Tạo sản phẩm mẫu..." -ForegroundColor Yellow
$products = @(
    @{code="SP001"; name="Coca Cola 330ml"; category="beverage"; unit="bottle"; costPrice=12000; sellingPrice=15000; currentStock=100; minStockLevel=10},
    @{code="SP002"; name="Pepsi 330ml"; category="beverage"; unit="bottle"; costPrice=11000; sellingPrice=14000; currentStock=50; minStockLevel=10},
    @{code="SP003"; name="Bánh mì thịt"; category="food"; unit="piece"; costPrice=15000; sellingPrice=20000; currentStock=30; minStockLevel=5}
)

foreach ($product in $products) {
    $productBody = $product | ConvertTo-Json
    try {
        $result = Invoke-RestMethod -Uri "http://localhost:5000/api/products" -Method POST -Body $productBody -ContentType "application/json" -Headers $headers
        Write-Host "✅ Tạo sản phẩm: $($product.name)" -ForegroundColor Green
    } catch {
        Write-Host "⚠️ Sản phẩm $($product.name) đã tồn tại" -ForegroundColor Yellow
    }
}

# 3. Lấy danh sách sản phẩm
Write-Host "`n3. 📋 Danh sách sản phẩm hiện tại:" -ForegroundColor Yellow
$productList = Invoke-RestMethod -Uri "http://localhost:5000/api/products" -Method GET -Headers $headers
$productList.data.products | Select-Object code, name, category, currentStock, sellingPrice | Format-Table

# 4. Tạo khách hàng mẫu
Write-Host "`n4. 👥 Tạo khách hàng mẫu..." -ForegroundColor Yellow
$customers = @(
    @{firstName="Nguyễn"; lastName="Văn A"; phone="0123456789"; email="nguyenvana@example.com"},
    @{firstName="Trần"; lastName="Thị B"; phone="0987654321"; email="tranthib@example.com"},
    @{firstName="Lê"; lastName="Văn C"; phone="0111222333"; email="levanc@example.com"}
)

foreach ($customer in $customers) {
    $customerBody = $customer | ConvertTo-Json
    try {
        $result = Invoke-RestMethod -Uri "http://localhost:5000/api/customers" -Method POST -Body $customerBody -ContentType "application/json" -Headers $headers
        Write-Host "✅ Tạo khách hàng: $($customer.firstName) $($customer.lastName)" -ForegroundColor Green
    } catch {
        Write-Host "⚠️ Khách hàng $($customer.firstName) $($customer.lastName) đã tồn tại" -ForegroundColor Yellow
    }
}

# 5. Lấy danh sách khách hàng
Write-Host "`n5. 👥 Danh sách khách hàng:" -ForegroundColor Yellow
$customerList = Invoke-RestMethod -Uri "http://localhost:5000/api/customers" -Method GET -Headers $headers
$customerList.data.customers | Select-Object customerCode, firstName, lastName, phone, membershipTier, totalSpent | Format-Table

# 6. Kiểm tra tồn kho thấp
Write-Host "`n6. ⚠️ Kiểm tra sản phẩm tồn kho thấp:" -ForegroundColor Yellow
try {
    $lowStock = Invoke-RestMethod -Uri "http://localhost:5000/api/products/reports/low-stock" -Method GET -Headers $headers
    if ($lowStock.data.products.Count -gt 0) {
        $lowStock.data.products | Select-Object code, name, currentStock, minStockLevel | Format-Table
    } else {
        Write-Host "✅ Không có sản phẩm nào tồn kho thấp" -ForegroundColor Green
    }
} catch {
    Write-Host "❌ Không thể kiểm tra tồn kho thấp" -ForegroundColor Red
}

# 7. Tạo user nhân viên
Write-Host "`n7. 👤 Tạo nhân viên bán hàng..." -ForegroundColor Yellow
$staffBody = @{
    username="cashier1"
    email="cashier1@example.com"
    password="cashier123"
    fullName="Nhân viên Bán hàng 1"
    role="cashier"
    phone="0999888777"
} | ConvertTo-Json

try {
    $staffResult = Invoke-RestMethod -Uri "http://localhost:5000/api/users" -Method POST -Body $staffBody -ContentType "application/json" -Headers $headers
    Write-Host "✅ Tạo nhân viên: $($staffResult.data.user.fullName)" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Nhân viên đã tồn tại" -ForegroundColor Yellow
}

# 8. Lấy thống kê users
Write-Host "`n8. 📊 Thống kê người dùng:" -ForegroundColor Yellow
try {
    $userStats = Invoke-RestMethod -Uri "http://localhost:5000/api/users/stats/overview" -Method GET -Headers $headers
    Write-Host "Tổng số users: $($userStats.data.stats.totalUsers)" -ForegroundColor Cyan
    Write-Host "Users hoạt động: $($userStats.data.stats.activeUsers)" -ForegroundColor Cyan
    Write-Host "Users bị khóa: $($userStats.data.stats.lockedUsers)" -ForegroundColor Cyan
} catch {
    Write-Host "❌ Không thể lấy thống kê users" -ForegroundColor Red
}

# 9. Test Health Check
Write-Host "`n9. 🏥 Kiểm tra sức khỏe hệ thống:" -ForegroundColor Yellow
$health = Invoke-RestMethod -Uri "http://localhost:5000/api/health" -Method GET
Write-Host "Status: $($health.status)" -ForegroundColor Cyan
Write-Host "Database: $($health.database)" -ForegroundColor Cyan
Write-Host "Uptime: $([math]::Round($health.uptime, 2)) giây" -ForegroundColor Cyan

Write-Host "`n🎉 DEMO HOÀN THÀNH!" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green
Write-Host "Hệ thống đang chạy tại: http://localhost:5000" -ForegroundColor Cyan
Write-Host "Health Check: http://localhost:5000/api/health" -ForegroundColor Cyan
Write-Host "API Documentation: Xem file README-SETUP.md" -ForegroundColor Cyan