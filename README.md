# Hire VN

Hệ thống quản lý tuyển dụng (ATS) hỗ trợ đăng tin, tiếp nhận hồ sơ, trích xuất CV PDF
bằng AI và đối sánh CV với mô tả công việc (JD). HR rà soát dữ liệu trước khi dùng
kết quả matching hoặc ra quyết định tuyển dụng.

## Chức năng chính

| Vai trò  | Chức năng                                                                                                               |
| -------- | ----------------------------------------------------------------------------------------------------------------------- |
| Ứng viên | Đăng ký, quản lý hồ sơ cá nhân và CV, xem tin đang mở, ứng tuyển và theo dõi kết quả                                    |
| HR       | Quản lý tin tuyển dụng, xem hồ sơ, rà soát dữ liệu CV, cấu hình matching, xem xếp hạng và cập nhật trạng thái ứng tuyển |
| Admin    | Quản lý tài khoản nhân sự, API quản trị trạng thái và lịch sử hồ sơ ứng tuyển                                           |

Luồng chính: tạo/mở tin → ứng viên tải CV và ứng tuyển → hệ thống trích xuất →
HR rà soát → matching/xếp hạng → HR hoặc Admin ra quyết định.
Ứng viên có thể nộp hồ sơ khi CV chưa parse xong, matching và quyết định cần dữ liệu đã được HR xác nhận.

## Công nghệ và cấu trúc

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS.
- **Backend:** Java 21, Spring Boot, Spring Security/JWT, JPA và Flyway.
- **Dữ liệu:** PostgreSQL 16 với pgvector, tệp CV lưu trên Cloudflare R2 qua API S3.
- **AI:** Gemini trích xuất nội dung và tạo embedding phục vụ matching.

```text
src/hire-vn-be/         Backend và test Java
src/hire-vn-fe/         Frontend và test giao diện
docs/kiem-thu/          Test case, ma trận truy vết và API smoke
docs/Baocao/            Báo cáo đồ án
docker/                Dockerfile phát triển
docker-compose.dev.yml PostgreSQL, backend và frontend
.env.example           Mẫu cấu hình cho môi trường phát triển
```

## Chạy bằng Docker

Cần Git và Docker Desktop đang chạy. Cách này không yêu cầu cài Java, Maven, Node.js
hoặc pnpm trên máy. Các lệnh dưới đây dùng **Git Bash**, bắt đầu tại thư mục gốc dự án.

### 1. Tạo cấu hình

Từ thư mục gốc, sao chép cấu hình mẫu, cập nhật `.env`

```bash
cp .env.example .env
```

Mở `.env` và chỉnh các nhóm sau. File mẫu có placeholder, chưa dùng nguyên trạng để chạy.

| Nhóm     | Cần cấu hình                                                                                                                                                                       |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database | `DB_USERNAME` khớp `POSTGRES_USER`, `DB_PASSWORD` khớp `POSTGRES_PASSWORD`. Giữ host `postgres:5432` trong `DB_URL` khi chạy backend bằng Docker, tên database khớp `POSTGRES_DB`. |
| JWT      | Thay `JWT_SECRET` bằng chuỗi Base64 của ít nhất 32 byte ngẫu nhiên.                                                                                                                |
| Admin    | Khi `ADMIN_BOOTSTRAP_ENABLED=true`, điền email, tên và password dài 8–72 ký tự.                                                                                                    |
| Tệp CV   | Điền `STORAGE_*` theo bucket R2/S3 của bạn để upload và đọc CV.                                                                                                                    |
| AI       | Điền `GEMINI_API_KEY`, `GEMINI_MODEL` phù hợp tài khoản để parse CV, kiểm tra cấu hình embedding khi chạy matching.                                                                |
| Frontend | Mặc định `NEXT_PUBLIC_API_URL=http://localhost:8080` và `CORS_ALLOWED_ORIGINS=http://localhost:3000`.                                                                              |

Mẫu dùng `hire_vn` cho cả user và tên database. Nếu đổi các giá trị này,
cập nhật đồng bộ nhóm `POSTGRES_*` và `DB_*`, điền cùng password cho hai nhóm.

Sinh JWT secret bằng Git Bash, rồi copy kết quả vào `JWT_SECRET`:

```bash
openssl rand -base64 32
```

`.env` dùng để lưu cấu hình và secret trên máy, đã được Git bỏ qua. Giữ placeholder
trong `.env.example`, dùng tài khoản và CV demo khi chia sẻ minh chứng.

### 2. Khởi động

```bash
docker compose -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.dev.yml ps
```

| Dịch vụ                 | Địa chỉ mặc định                      |
| ----------------------- | ------------------------------------- |
| Frontend                | http://localhost:3000                 |
| Backend API             | http://localhost:8080                 |
| Swagger UI              | http://localhost:8080/swagger         |
| OpenAPI JSON            | http://localhost:8080/v3/api-docs     |
| Health                  | http://localhost:8080/actuator/health |
| PostgreSQL từ máy local | `localhost:5433`                      |

Health `UP` chưa xác nhận storage và Gemini hoạt động, dùng luồng upload/parse/matching
để kiểm các tích hợp đó.

### 3. Đăng nhập và dùng thử

Admin được tạo khi khởi động nếu bật bootstrap và database chưa có Admin.
Đăng nhập bằng tài khoản đã cấu hình, sau đó tạo tài khoản HR. Ứng viên có thể tự đăng ký.

Để có sẵn HR và ứng viên demo, đặt `DEMO_ACCOUNTS_BOOTSTRAP_ENABLED=true`,
điền các biến `DEMO_HR_*` và `DEMO_CANDIDATE_*` trước khi khởi động.
Bootstrap bỏ qua tài khoản đã tồn tại đúng vai trò, đổi password trong `.env` không
đổi password của tài khoản đã được tạo.

## Phát triển và kiểm thử

Khi chạy ứng dụng trực tiếp trên máy, cần JDK 21 cho backend và Node.js 22.22.2,
pnpm 10 theo cấu hình CI frontend. Maven Wrapper có sẵn trong repo.

| Nhu cầu                                                        | Hướng dẫn                                           |
| -------------------------------------------------------------- | --------------------------------------------------- |
| Chạy backend local, cấu hình dịch vụ và API                    | [README backend](src/hire-vn-be/README.md)          |
| Chạy frontend local, cấu trúc giao diện và các lệnh phát triển | [README frontend](src/hire-vn-fe/README.md)         |
| Chạy test tự động hoặc API smoke thủ công                      | [README kiểm thử](docs/kiem-thu/README.md)          |
| Đối chiếu yêu cầu, source và bằng chứng kiểm thử               | [Ma trận truy vết](docs/kiem-thu/matran-truyvet.md) |

## Lệnh Docker thường dùng

Chạy từ thư mục gốc:

```bash
# Xem log
docker compose -f docker-compose.dev.yml logs -f backend frontend

# Dừng môi trường, giữ dữ liệu trong volume
docker compose -f docker-compose.dev.yml down
```

Nếu backend không lên, xem log và kiểm tra database, JWT, cấu hình bootstrap trước.
Backend trong Docker kết nối `postgres:5432`, backend chạy trên máy kết nối
`localhost:5433` theo cổng mặc định. Cấu hình chi tiết nằm trong
[.env.example](.env.example) và [docker-compose.dev.yml](docker-compose.dev.yml).
