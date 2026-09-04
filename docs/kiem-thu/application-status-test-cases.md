# Kiểm thử cập nhật trạng thái ứng viên (G2)

Phạm vi: HR sở hữu Job hoặc Admin thay đổi trạng thái ứng viên sau khi CV đã được HR review.

| Mã | API / tình huống | Kết quả mong đợi |
| --- | --- | --- |
| AS-01 | HR sở hữu Job `PATCH /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status` với CV `REVIEWED` | HTTP 200; status mới được lưu, có một dòng history và audit `APPLICATION_STATUS_CHANGED`. |
| AS-02 | HR đổi status khi CV `PENDING_REVIEW` | HTTP 400; status, history và audit không đổi. |
| AS-03 | HR khác gọi endpoint của Job không sở hữu | HTTP 404; không lộ hoặc thay đổi application. |
| AS-04 | Candidate gọi endpoint HR | HTTP 403. |
| AS-05 | Admin đổi status application bất kỳ có CV `REVIEWED` | HTTP 200; history ghi đúng admin là người thay đổi. |
| AS-06 | HR xem `GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status-history` | HTTP 200; trả theo thời gian tăng dần, chỉ gồm status, actor id và thời điểm; không có PII. |
| AS-07 | Gửi lại đúng status hiện tại | HTTP 200; idempotent, không tạo history/audit trùng. |

## Kiểm tra tự động

Từ `src/hire-vn-be`:

```bash
mvn spotless:check test "-Dtest=ApplicationStatusServiceTest,ApplicationStatusApiIntegrationTest"
```

Các test dùng dữ liệu giả và Testcontainers PostgreSQL pgvector, không gọi Gemini.
