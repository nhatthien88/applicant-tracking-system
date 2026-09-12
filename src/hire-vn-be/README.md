# Backend Hire VN

## Giới thiệu

Đây là backend Spring Boot của Hire VN. Hệ thống cung cấp xác thực, phân quyền theo vai trò,
quản lý tin tuyển dụng và đơn ứng tuyển, parse/duyệt CV, đối sánh ngữ nghĩa CV–JD, xếp hạng và
audit trail. Hướng dẫn chạy toàn hệ thống nằm trong [README gốc](../../README.md).

## Chạy backend

Từ thư mục này, sau khi PostgreSQL cục bộ đã chạy:

```powershell
mvn spring-boot:run
```

Cấu hình các biến môi trường cho database, JWT, R2 và Gemini theo
[README gốc](../../README.md) trước khi chạy.

Các địa chỉ cục bộ:

```text
Backend API:  http://localhost:8080
Swagger UI:   http://localhost:8080/swagger
OpenAPI JSON: http://localhost:8080/v3/api-docs
Health check: http://localhost:8080/actuator/health
```

Schema do Flyway quản lý; không sửa migration đã áp dụng. Khởi tạo PostgreSQL trống rồi chạy
backend để Flyway tự áp dụng migration. Dùng dữ liệu CV/JD, email, số điện thoại và tài khoản demo
giả; không gửi PII thật hoặc secret đến Gemini, object storage, log, test hay commit.
