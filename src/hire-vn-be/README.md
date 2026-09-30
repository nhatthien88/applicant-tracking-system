# Hire VN Backend

REST API cho hệ thống tuyển dụng Hire VN: xác thực và phân quyền, tin tuyển dụng, CV,
đơn ứng tuyển, trích xuất dữ liệu CV, HR review, đối sánh CV–JD và lịch sử xử lý.

Backend dùng **Java 21**, **Spring Boot 4.0.7**, PostgreSQL 16 với pgvector và Flyway.
Maven Wrapper trong repo tải Maven 3.9.16, không cần cài Maven riêng.

## Chạy bằng Docker

Để chạy cả hệ thống hoặc chỉ backend và database, xem phần cấu hình `.env` trong
[README chính](../../README.md). Sau khi cấu hình, chạy từ thư mục gốc:

```bash
docker compose -f docker-compose.dev.yml up -d --build postgres backend
docker compose -f docker-compose.dev.yml logs -f backend
```

## Chạy backend trên máy

Các lệnh dưới đây dùng **Git Bash**, bắt đầu tại thư mục gốc dự án.
Cần JDK 21, Docker Desktop đang chạy và file `.env` đã cấu hình theo README chính.

Khởi động database PostgreSQL/pgvector bằng Compose:

```bash
docker compose -f docker-compose.dev.yml up -d postgres
cd src/hire-vn-be
./mvnw -v
```

Nếu backend Docker đang chạy, dừng service `backend` trước để giải phóng cổng 8080.
Sau đó chạy backend local, dùng lại file `.env` ở gốc:

```bash
SPRING_CONFIG_ADDITIONAL_LOCATION='file:../../.env[.properties]' \
DB_URL='jdbc:postgresql://localhost:5433/hire_vn' \
./mvnw spring-boot:run
```

Thay `5433` và `hire_vn` nếu đã đổi `POSTGRES_PORT` hoặc `POSTGRES_DB`.
`DB_USERNAME`/`DB_PASSWORD` phải khớp `POSTGRES_USER`/`POSTGRES_PASSWORD`.
Trong Docker, địa chỉ database là `postgres:5432`, khi chạy trên máy, dùng cổng đã publish
ở `localhost` như lệnh trên.

Cấu hình dự án nạp `.env` trong thư mục đang chạy. Biến
`SPRING_CONFIG_ADDITIONAL_LOCATION` ở trên giúp đọc file `.env` tại gốc repo,
`DB_URL` trên dòng lệnh ghi đè địa chỉ database trong file đó.

## Cấu hình

Mẫu cấu hình nằm ở [`.env.example`](../../.env.example), giá trị mặc định và các tùy chọn đầy đủ
nằm trong [`application.yaml`](src/main/resources/application.yaml).

| Nhóm              | Biến chính                                                                                         | Mục đích                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Database          | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`                                                             | Kết nối PostgreSQL có pgvector                                                            |
| JWT               | `JWT_SECRET`, `TOKEN_EXPIRATION`                                                                   | Secret Base64 tối thiểu 32 byte sau giải mã, thời hạn token tính bằng ms, mặc định 900000 |
| CORS              | `CORS_ALLOWED_ORIGINS`                                                                             | Origin frontend, mặc định `http://localhost:3000`                                         |
| Storage           | `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY` | Lưu/đọc PDF qua S3-compatible storage, ví dụ Cloudflare R2                                |
| Gemini            | `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_BASE_URL`                                                | Trích xuất dữ liệu CV, nhóm `GEMINI_EMBEDDING_*` cấu hình embedding phục vụ matching      |
| Tài khoản ban đầu | `ADMIN_BOOTSTRAP_ENABLED`, `ADMIN_*`, `DEMO_ACCOUNTS_BOOTSTRAP_ENABLED`, `DEMO_*`                  | Tạo tài khoản ban đầu khi được bật, tài khoản demo dùng cho môi trường phát triển         |

Các biến storage và Gemini cần có giá trị cấu hình hợp lệ để tạo application context.
Muốn chạy luồng upload, parse và matching thực tế cần dịch vụ cùng thông tin truy cập hoạt động.
Giữ secret trong `.env` hoặc biến môi trường, không đưa vào source hay file request dùng chung.

Flyway tự áp dụng migration trong [`db/migration`](src/main/resources/db/migration) khi khởi động,
Hibernate chỉ kiểm tra schema (`ddl-auto: validate`). Thêm migration mới khi đổi schema,
không sửa migration đã áp dụng.

Profile [`prod`](src/main/resources/application-prod.yaml) tắt Swagger/OpenAPI mặc định
và yêu cầu cấu hình CORS. File Compose hiện tại phục vụ phát triển.

## API và luồng chính

| Địa chỉ local                           | Nội dung           |
| --------------------------------------- | ------------------ |
| `http://localhost:8080/api/v1`          | API base URL       |
| `http://localhost:8080/swagger`         | Swagger UI         |
| `http://localhost:8080/v3/api-docs`     | OpenAPI JSON       |
| `http://localhost:8080/actuator/health` | Trạng thái backend |

Đăng ký qua `/api/v1/auth/register` tạo tài khoản `CANDIDATE`. Đăng nhập qua
`/api/v1/auth/login` và gửi access token bằng header `Authorization: Bearer <token>`.
Admin tạo tài khoản nhân sự qua `/api/v1/admin/users`. HR và Admin có nhóm API riêng,
HR chỉ thao tác dữ liệu tuyển dụng thuộc phạm vi được cấp quyền.
Danh sách/chi tiết job `OPEN` tại `/api/v1/candidate/jobs` cho phép xem trước khi đăng nhập.

Luồng CV và ứng tuyển:

1. Candidate tải PDF lên, mỗi file tối đa 5 MiB, mỗi candidate tối đa 3 CV đang hoạt động.
2. Worker trích xuất dữ liệu bất đồng bộ. Candidate có thể ứng tuyển bằng CV đang hoạt động
   khi job `OPEN`, kể cả khi parse chưa hoàn tất.
3. HR kiểm tra, chỉnh sửa và xác nhận dữ liệu CV. CV phải được review trước khi matching
   hoặc ra quyết định trên đơn ứng tuyển. Lưu review sẽ đưa yêu cầu tính lại matching vào hàng đợi.
4. Matching trả điểm, giải thích và danh sách xếp hạng. HR/Admin xử lý trạng thái đơn,
   thay đổi trạng thái được lưu lịch sử.

Xem request mẫu và thứ tự thao tác trong
[`ats-api-smoke.http`](../../docs/kiem-thu/ats-api-smoke.http).

## Kiểm tra và build

Chạy từ `src/hire-vn-be`:

```bash
./mvnw -B spotless:check verify
```

Lệnh này kiểm tra format, chạy test và đóng gói JAR, tương ứng các bước kiểm tra của CI.
Khi chỉ cần chạy test, dùng `./mvnw -B test`. Checkstyle chạy ở phase `validate` của Maven.
Nếu cần sửa format Java, chạy `./mvnw spotless:apply` rồi kiểm tra diff.

Integration test dùng Testcontainers với image `pgvector/pgvector:pg16`, nên Docker phải hoạt động.
Test tự tạo database riêng và cấp cấu hình test, không cần khởi động Compose hay dùng khóa
R2/Gemini thật. Kết quả nằm trong `target/surefire-reports/`, JAR sau `verify` nằm ở
`target/hire-vn-0.0.1-SNAPSHOT.jar`.

Hướng dẫn kiểm thử và phạm vi bằng chứng nằm trong [tài liệu kiểm thử](../../docs/kiem-thu/README.md).

## Cấu trúc mã nguồn

Các module nằm trong `src/main/java/com/tnt/hire_vn`:

| Module                      | Trách nhiệm                                               |
| --------------------------- | --------------------------------------------------------- |
| `security`, `user`, `admin` | Xác thực, phân quyền, hồ sơ cá nhân và quản trị tài khoản |
| `job`, `application`        | Tin tuyển dụng, đơn ứng tuyển và lịch sử trạng thái       |
| `resume`                    | Upload, hàng đợi parse và review dữ liệu CV               |
| `matching`                  | Cấu hình trọng số, tính điểm và xếp hạng                  |
| `storage`, `common/ai`      | Object storage, Gemini extraction và embedding            |
| `common`, `config`          | Xử lý lỗi, audit, cấu hình và bootstrap                   |

Test đặt trong `src/test/java`, cấu hình ứng dụng và migration nằm trong `src/main/resources`.
