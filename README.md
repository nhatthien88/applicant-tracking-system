# Hire VN — Hệ thống quản lý tuyển dụng và trích xuất CV

## Giới thiệu

Hire VN là hệ thống quản lý tuyển dụng (ATS) hỗ trợ quản lý tin tuyển dụng, tài khoản ứng viên,
tải CV PDF, trích xuất và HR duyệt dữ liệu bằng AI, cùng chức năng đối sánh/xếp hạng CV theo JD.

Mục tiêu là giảm công việc sàng lọc thủ công bằng cách trích xuất thông tin có cấu trúc từ CV và
hỗ trợ nhà tuyển dụng so sánh ứng viên với yêu cầu công việc. Luồng MVP chính là: Admin tạo HR,
HR tạo tin, ứng viên tải CV và nộp đơn, HR duyệt dữ liệu CV rồi xem kết quả đối sánh/xếp hạng.

## Công nghệ sử dụng

- Frontend: Next.js, React, TypeScript
- Backend: Spring Boot, Spring Security, JPA/Hibernate
- Cơ sở dữ liệu: PostgreSQL với pgvector
- Migration: Flyway
- Lưu tệp: Cloudflare R2 tương thích S3
- Môi trường phát triển: Docker, Docker Compose
- Chất lượng mã: EditorConfig, Spotless, Checkstyle

## Cấu trúc dự án

```text
docs/                  Tài liệu kỹ thuật, kiểm thử và báo cáo tuần
src/hire-vn-be/        Backend Spring Boot
src/hire-vn-fe/        Frontend Next.js
docker-compose.dev.yml Docker Compose cho môi trường phát triển
.env.example           Mẫu biến môi trường cho Docker
```

## Yêu cầu môi trường

- JDK 21
- Maven 3.9 trở lên
- Docker Desktop
- Node.js 20 trở lên
- pnpm (khi chạy frontend cục bộ)

## Chạy bằng Docker

Từ thư mục gốc, sao chép cấu hình mẫu, cập nhật `.env` rồi khởi động toàn bộ dịch vụ:

```powershell
Copy-Item .env.example .env
docker compose -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.dev.yml ps
```

Mở các địa chỉ sau:

```text
Frontend:            http://localhost:3000
Backend API:         http://localhost:8080
Swagger UI:          http://localhost:8080/swagger
OpenAPI JSON:        http://localhost:8080/v3/api-docs
Kiểm tra sức khỏe:   http://localhost:8080/actuator/health
PostgreSQL:          localhost:5433
```

Dừng môi trường phát triển:

```powershell
docker compose -f docker-compose.dev.yml down
```

Không đưa password, API key, JWT, CV thật, email hoặc số điện thoại thật vào `.env`, request
mẫu, ảnh chụp, seed hay commit. Chỉ dùng dữ liệu demo giả.

## Cấu hình môi trường và dữ liệu demo

Mở `.env` được tạo từ mẫu và thay các giá trị phù hợp với máy cục bộ. Những biến chính gồm:

```env
POSTGRES_PORT=5433
POSTGRES_DB=hire_vn
POSTGRES_USER=hire_vn
POSTGRES_PASSWORD=change_me
DB_URL=jdbc:postgresql://postgres:5432/hire_vn
DB_USERNAME=hire_vn
DB_PASSWORD=change_me
JWT_SECRET=<base64-cua-it-nhat-32-byte-ngau-nhien>
ADMIN_BOOTSTRAP_ENABLED=true
ADMIN_EMAIL=admin.demo@example.test
ADMIN_PASSWORD=Password123!
DEMO_ACCOUNTS_BOOTSTRAP_ENABLED=true
DEMO_HR_EMAIL=hr.demo@example.test
DEMO_HR_PASSWORD=<local-demo-password>
DEMO_HR_FULL_NAME=Demo HR
DEMO_CANDIDATE_EMAIL=candidate.demo@example.test
DEMO_CANDIDATE_PASSWORD=<local-demo-password>
DEMO_CANDIDATE_FULL_NAME=Demo Candidate
```

## Chạy cục bộ không dùng container ứng dụng

Dùng cách này khi cần hot-reload frontend/backend. Chỉ chạy PostgreSQL qua Docker; không chạy
đồng thời container backend/frontend để tránh trùng cổng `8080` và `3000`.

```powershell
docker compose -f docker-compose.dev.yml up -d postgres
```

### Backend

```powershell
Set-Location src/hire-vn-be
mvn spring-boot:run
```

Backend chạy tại `http://localhost:8080`. Hướng dẫn chi tiết về cấu hình Gemini, matching,
migration, production profile, kiểm thử và chất lượng mã nằm trong
[README backend](src/hire-vn-be/README.md).

### Frontend

```powershell
Set-Location src/hire-vn-fe
pnpm install
pnpm dev
```

Frontend chạy tại `http://localhost:3000` và gọi backend qua biến:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

## Kiểm thử

Chạy quality gate backend:

```powershell
Set-Location src/hire-vn-be
mvn spotless:check test
```

Chạy quality gate frontend:

```powershell
Set-Location src/hire-vn-fe
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Test case và ma trận truy vết nằm
trong [`docs/kiem-thu/`](docs/kiem-thu/README.md).

## Tài liệu bổ sung

- [Tài liệu kiểm thử](docs/kiem-thu/README.md)
