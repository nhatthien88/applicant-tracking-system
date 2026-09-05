# Test case — Đối sánh CV–JD và ranking

Alias lịch sử: `MT-01..08`. Mã chuẩn hiện hành: `TC-MATCH-*`. Kỹ thuật: bảng quyết định
ownership × review status × cấu hình. Chỉ dùng CV/JD demo; embedding provider được mock trong unit test.

## TC-MATCH-001 — HR sở hữu job xem và sửa config hợp lệ

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-001 |
| Chức năng / UC | UC cấu hình matching; BR-06 |
| Mục tiêu | Đọc default và cập nhật trọng số có optimistic version. |
| Tiền điều kiện | H sở hữu J; config của J version `0`. |
| Dữ liệu đầu vào | `GET` rồi `PATCH /api/v1/hr/jobs/{J}/matches/config`; token H; body có version `0`, skills `50`, experience `35`, education `15`, thresholds `70/50`. |
| Các bước | 1. GET config. 2. PATCH config. 3. Kiểm response. |
| Kết quả mong đợi | HTTP `200`; default/updated weights tổng `100`, response có version mới. |
| Kết quả thực tế | `MatchingApiIntegrationTest.matchingEndpoints_withOwnerHr_shouldManageConfigAndReturnAnEmptyResultPage` pass. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-MATCH-002 — Chặn tổng trọng số khác 100

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-002 |
| Chức năng / UC | UC cấu hình matching; BR-06 |
| Mục tiêu | Không ghi cấu hình sai tổng trọng số. |
| Tiền điều kiện | H sở hữu J, config hiện hữu. |
| Dữ liệu đầu vào | PATCH config với weights `50`, `35`, `10` (tổng `95`). |
| Các bước | 1. Gửi PATCH. 2. Đọc lại config. |
| Kết quả mong đợi | HTTP `400`; cấu hình database không đổi. |
| Kết quả thực tế | `MatchingApiIntegrationTest.matchingConfig_withInvalidWeightTotal_shouldReturnBadRequest` pass. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-MATCH-003 — Chỉ matching CV đã review

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-003 |
| Chức năng / UC | UC recalculate matching; BR-03 |
| Mục tiêu | Không gọi embedding hoặc tạo kết quả cho CV `PENDING_REVIEW`. |
| Tiền điều kiện | H sở hữu J; application A có parsed resume `PENDING_REVIEW`. |
| Dữ liệu đầu vào | `POST /api/v1/hr/jobs/{J}/matches/recalculate`; token H. |
| Các bước | 1. Gọi recalculation. 2. Kiểm count và mock provider. |
| Kết quả mong đợi | `recalculatedCount=0`; embedding provider không được gọi; application status không đổi. |
| Kết quả thực tế | `MatchingServiceTest.recalculateMatches_withoutReviewedResume_shouldNotCallEmbeddingProvider` pass. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-MATCH-004 — Lưu điểm, giải thích và rank cho CV đã review

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-004 |
| Chức năng / UC | UC matching và ranking; BR-05 |
| Mục tiêu | Kết quả có điểm thành phần, explanation và thứ hạng, không chứa CV thô/PII. |
| Tiền điều kiện | H sở hữu J; A có parsed resume `REVIEWED`; dữ liệu CV/JD demo; embedding client mock. |
| Dữ liệu đầu vào | POST recalculation rồi `GET /api/v1/hr/jobs/{J}/matches?page=0&size=10`. |
| Các bước | 1. Recalculate. 2. Đọc ranked page. 3. Kiểm dữ liệu lưu. |
| Kết quả mong đợi | Có result với overall/component scores, matched skills, explanation và rank; không đổi application status. |
| Kết quả thực tế | `MatchingServiceTest.recalculateMatches_shouldUseOnlyReviewedResumesAndKeepApplicationStatusUntouched` và `MatchingDataRepositoryIntegrationTest.matchingStorage_shouldPersistPgvectorEmbeddingsAndRankedResult` pass. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-MATCH-005 — Chặn HR không sở hữu job

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-005 |
| Chức năng / UC | UC matching; SE-06 |
| Mục tiêu | Không lộ config/result job khác. |
| Tiền điều kiện | H sở hữu J; H2 không sở hữu J. |
| Dữ liệu đầu vào | GET config, GET results và POST recalculate với token H2. |
| Các bước | 1. H2 gọi từng endpoint. 2. Kiểm response. |
| Kết quả mong đợi | Mỗi endpoint HTTP `404`; không thay đổi dữ liệu J. |
| Kết quả thực tế | `MatchingApiIntegrationTest.matchingEndpoints_withNonOwnerHr_shouldNotExposeJobData` pass. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## Khoảng trống đã ghi nhận

Chưa có test tự động riêng cho cache hash lần hai và giới hạn
`GEMINI_EMBEDDING_MAX_CANDIDATES_PER_RUN`; hai mục này không được đánh dấu Pass và cần bổ sung
trước Round 2.
