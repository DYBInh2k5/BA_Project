Write-Host "DEMO HE THONG QUAN LY BAN HANG" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green

# 1. Health Check
Write-Host "`n1. Kiem tra he thong..." -ForegroundColor Yellow
$health = Invoke-RestMethod -Uri "http://localhost:5000/api/health" -Method GET
Write-Host "Status: $($health.status)" -ForegroundColor Cyan
Write-Host "Database: $($health.database)" -ForegroundColor Cyan

# 2. Lay danh sach san pham
Write-Host "`n2. Danh sach san pham:" -ForegroundColor Yellow
$loginBody = @{username="admin"; password="admin123"} | ConvertTo-Json
$loginResponse = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/login" -Method POST -Body $loginBody -ContentType "application/json"
$headers = @{Authorization="Bearer $($loginResponse.data.token)"}

$products = Invoke-RestMethod -Uri "http://localhost:5000/api/products" -Method GET -Headers $headers
$products.data.products | Select-Object code, name, currentStock, sellingPrice | Format-Table

# 3. Lay danh sach khach hang
Write-Host "`n3. Danh sach khach hang:" -ForegroundColor Yellow
$customers = Invoke-RestMethod -Uri "http://localhost:5000/api/customers" -Method GET -Headers $headers
$customers.data.customers | Select-Object customerCode, firstName, lastName, phone | Format-Table

Write-Host "`nHe thong dang chay tai: http://localhost:5000" -ForegroundColor Green