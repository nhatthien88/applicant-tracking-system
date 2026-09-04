# Kiểm thử đối sánh CV - JD (G3)

Phạm vi: HR chấm điểm các CV đã được rà soát cho một tin tuyển dụng do chính HR đó sở hữu.

## Điều kiện chuẩn bị

- PostgreSQL phải dùng image `pgvector/pgvector:pg16`.
- Tạo một job, application và parsed resume. Parsed resume phải có `reviewStatus = REVIEWED`.
- Chỉ dùng JD/CV demo, không dùng dữ liệu cá nhân thật khi cấu hình Gemini.

| Mã | API / tình huống | Kết quả mong đợi |
| --- | --- | --- |
| MT-01 | `GET /api/v1/hr/jobs/{jobId}/matches/config` bằng HR sở hữu job | Trả cấu hình mặc định: skills 50, experience 35, education 15, strong 70, potential 50. |
| MT-02 | `PATCH /api/v1/hr/jobs/{jobId}/matches/config` với tổng trọng số khác 100 | HTTP 400; cấu hình không bị ghi. |
| MT-03 | Gọi `POST /api/v1/hr/jobs/{jobId}/matches/recalculate` khi có CV `PENDING_REVIEW` | CV chưa duyệt bị bỏ qua; không tạo kết quả, không đổi application status. |
| MT-04 | Gọi recalculation khi CV đã `REVIEWED` | Lưu embedding 768 chiều, match result, các điểm thành phần, danh sách kỹ năng và explanation. |
| MT-05 | Gọi recalculation lần hai khi JD/CV không đổi | Hash cache được tái dùng; không gọi embedding provider cho bản ghi không đổi. |
| MT-06 | `GET /api/v1/hr/jobs/{jobId}/matches?page=0&size=10` | Trả `PageResponse`, sắp giảm theo overall score, có rank và không có CV thô/PII. |
| MT-07 | HR không sở hữu job gọi bất kỳ API matching nào | HTTP 404, không trả config hoặc kết quả của job khác. |
| MT-08 | Có quá `GEMINI_EMBEDDING_MAX_CANDIDATES_PER_RUN` CV đã duyệt | HTTP 400 trước khi gọi Gemini; người dùng cần chia nhỏ phạm vi demo. |

## Kiểm tra tự động

Từ `src/hire-vn-be`:

```bash
mvn spotless:check test "-Dtest=MatchingServiceTest,MatchingDataRepositoryIntegrationTest"
```

`MatchingServiceTest` mock embedding provider nên không phát sinh phí. `MatchingDataRepositoryIntegrationTest` chạy PostgreSQL pgvector qua Testcontainers và xác minh Flyway V3, vector cosine similarity, cùng lưu kết quả xếp hạng.
