# Quy ước kiểm thử

Thư mục này là nguồn test case chính thức của dự án. Mỗi test case dùng mã
`TC-<MODULE>-<NNN>` và có đủ chín trường theo TC-03: mã, use case, mục tiêu,
tiền điều kiện, dữ liệu đầu vào, bước chạy, kết quả mong đợi, kết quả thực tế và
trạng thái.

## Bằng chứng chạy

Lượt chạy gần nhất là **2026-09-12**. Các lệnh đã chạy:

```powershell
Set-Location src/hire-vn-be
mvn spotless:check test

Set-Location ../hire-vn-fe
pnpm lint
pnpm typecheck
& .\node_modules\.bin\vitest.cmd run --maxWorkers=4 --reporter=dot
pnpm build
```

Kết quả backend: **178 tests passed, 0 failures, 0 errors**; Spotless và Checkstyle không có vi
phạm. PostgreSQL Testcontainers đã áp dụng sạch 7 Flyway migrations, gồm matching background job.
Kết quả frontend: **402 tests passed**; lint, typecheck và production build đều thành công.

## Kỹ thuật kiểm thử

- Job: phân vùng tương đương, kiểm thử chuyển trạng thái và optimistic locking.
- Application/Resume: phân vùng tương đương, kiểm thử quyền theo role và ownership.
- Matching: bảng quyết định cho ownership, trạng thái review và cấu hình trọng số.
- Auth: phân vùng tương đương và giá trị biên cho rate limit.

## Ánh xạ mã cũ

Các nhãn `APP-xx`, `AS-xx` và `MT-xx` trong tài liệu cũ được ngừng dùng làm mã test case.
Chúng được giữ như alias lịch sử trong từng file; mã `TC-*` là mã được dùng cho traceability,
báo lỗi và báo cáo từ thời điểm này. Cách này giữ dấu vết cũ nhưng không cấp lại hay tái sử dụng mã.

## Chạy thủ công

File `ats-api-smoke.http` cung cấp request mẫu. Thay token, ID và dữ liệu demo trước khi chạy;
không đưa token hoặc PII thật vào file này.

Khi cần ảnh minh chứng demo, chụp response Swagger hoặc REST client của các request trong file
này sau khi thay token/ID demo; không chụp `.env`, JWT, API key, raw CV hoặc PII thật.
