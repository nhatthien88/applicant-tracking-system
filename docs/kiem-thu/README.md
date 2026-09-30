# Kiểm thử Hire VN

Thư mục này chứa test case nghiệp vụ, ma trận truy vết và kịch bản API smoke.
Test tự động nằm trong source backend/frontend.

## Tài liệu

| File                                                                 | Nội dung                                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [auth-test-cases.md](auth-test-cases.md)                             | Đăng ký, đăng nhập, rate limit và bootstrap tài khoản demo                 |
| [job-test-cases.md](job-test-cases.md)                               | Tin tuyển dụng, phân quyền, vòng đời và xử lý cập nhật đồng thời           |
| [application-test-cases.md](application-test-cases.md)               | Ứng tuyển, chống trùng và quyền truy cập hồ sơ                             |
| [application-status-test-cases.md](application-status-test-cases.md) | Quyết định HR/Admin, trạng thái kết thúc, history/audit và xử lý đồng thời |
| [resume-test-cases.md](resume-test-cases.md)                         | Upload PDF, parse/retry, review, source trace và xóa mềm                   |
| [matching-test-cases.md](matching-test-cases.md)                     | Cấu hình, queue, ranking, kỹ năng và kinh nghiệm                           |
| [matran-truyvet.md](matran-truyvet.md)                               | Yêu cầu → use case → source/test case, bằng chứng và phần chưa kiểm        |
| [ats-api-smoke.http](ats-api-smoke.http)                             | Request API chạy thủ công theo luồng nghiệp vụ                             |

## Chạy test tự động

Các ví dụ dùng **Git Bash**. Mỗi khối chuyển thư mục dưới đây bắt đầu từ **root repository**.

### Backend

Cần JDK **21** và Docker đang chạy. Integration test dùng Testcontainers tạo
PostgreSQL/pgvector riêng, không cần mở backend hay PostgreSQL development trước.

```bash
cd src/hire-vn-be
./mvnw -B spotless:check verify
```

Lệnh kiểm định dạng, chạy test và build backend. Checkstyle tự chạy ở phase
`validate`. Maven Wrapper tải Maven theo phiên bản được lưu trong repo.

Để chạy riêng nhóm job, từ thư mục backend:

```bash
./mvnw -B '-Dtest=JobServiceTest,JobApiIntegrationTest' test
```

- Test Java: [src/test/java](../../src/hire-vn-be/src/test/java).
- Kết quả test: `src/hire-vn-be/target/surefire-reports/`.
- Kết quả Checkstyle: `src/hire-vn-be/target/checkstyle-result.xml`.

Đối chiếu tổng kết Maven với các suite đã chọn. Thư mục report có thể còn XML của
lượt trước, không cộng tất cả report để tính kết quả của một lượt chọn lọc.

### Frontend

Dùng Node.js **22.22.2** và pnpm **10** theo CI:

```bash
cd src/hire-vn-fe
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

`pnpm test` chạy Vitest một lượt với `--maxWorkers=1`.
Unit/component test không yêu cầu backend đang chạy và không thay thế kiểm thử
toàn bộ luồng trên trình duyệt.

Các bước kiểm tra được định nghĩa tại [Backend CI](../../.github/workflows/backend-ci.yml),
[Frontend CI](../../.github/workflows/frontend-ci.yml),
[pom.xml](../../src/hire-vn-be/pom.xml) và
[package.json](../../src/hire-vn-fe/package.json).

## Chạy API smoke thủ công

Chuẩn bị backend/database, tài khoản HR và ứng viên demo. Để chạy đủ luồng CV/AI,
cần cấu hình storage và Gemini theo [hướng dẫn dự án](../../README.md).

Từ root repository, tạo bản local nếu chưa có:

```bash
cp docs/kiem-thu/ats-api-smoke.http docs/kiem-thu/ats-api-smoke.local.http
```

Bản `*.local.http` trong thư mục này đã được Git bỏ qua. Giữ placeholder trong
bản mẫu được commit.

1. Mở bản local bằng công cụ hỗ trợ `.http`, chẳng hạn extension REST Client trong VS Code.
2. Điền `baseUrl`, tài khoản demo và đường dẫn PDF hợp lệ, có text, không quá **5 MiB**.
3. Gửi từng request theo số thứ tự, copy token, ID và version từ response vào biến tương ứng.
4. Ở bước parse/matching, đọc trạng thái và làm theo hướng dẫn chờ/retry trong file.
5. Đối chiếu HTTP status/dữ liệu với “Mong đợi”, rồi ghi kết quả thực tế.

Luồng chính: login → tạo/mở job → upload CV → ứng tuyển → chờ parse → HR review →
chờ matching → ranking → quyết định → history. Review tự đưa matching vào hàng đợi.

File không tự điền token/ID, không tự polling và không tự chấm Pass/Fail.
Chạy từng request vì có bước chờ, ca lỗi và thao tác dọn dữ liệu tùy chọn.
Khi chạy lại, lưu ý giới hạn **3 CV active**, mỗi ứng viên chỉ nộp một lần/job và
`ACCEPTED`/`REJECTED` là trạng thái kết thúc.
