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
| Kết quả thực tế | `MatchingServiceTest.recalculateMatches_withoutReviewedResume_shouldNotCallEmbeddingProvider` pass. Worker xử lý background job, không đổi application status. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-MATCH-004 — Lưu điểm, giải thích và rank cho CV đã review

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-004 |
| Chức năng / UC | UC matching và ranking; BR-05 |
| Mục tiêu | Kết quả có điểm thành phần, explanation và thứ hạng; không chứa CV thô, email hoặc số điện thoại. |
| Tiền điều kiện | H sở hữu J; A có parsed resume `REVIEWED`; dữ liệu CV/JD demo; embedding client mock. |
| Dữ liệu đầu vào | POST recalculation (nhận `202` + job ID), đọc trạng thái job, rồi `GET /api/v1/hr/jobs/{J}/matches?page=0&size=10`. |
| Các bước | 1. Queue recalculation. 2. Đọc trạng thái background job. 3. Đọc ranked page. 4. Kiểm dữ liệu lưu. |
| Kết quả mong đợi | Có result với overall/component scores, matched skills, explanation và rank; không trả CV thô, email hoặc số điện thoại; không đổi application status. |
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
| Kết quả mong đợi | Mỗi endpoint HTTP `404`; không thay đổi dữ liệu J và không ghi `MATCH_RESULTS_VIEWED` cho H2. |
| Kết quả thực tế | `MatchingApiIntegrationTest.matchingEndpoints_withNonOwnerHr_shouldNotExposeJobData` pass, kiểm cả ranking và audit. |
| Trạng thái | Pass — Quality gate 2026-09-12. |

## Khoảng trống đã ghi nhận

Chưa có test tự động riêng cho cache hash lần hai và giới hạn
`GEMINI_EMBEDDING_MAX_CANDIDATES_PER_RUN`; hai mục này không được đánh dấu Pass và cần bổ sung
trước Round 2.

## TC-MATCH-006 — Queue matching background job

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-006 |
| Chức năng / UC | UC recalculate matching; AP-08 |
| Mục tiêu | Không chờ Gemini embedding trong HTTP request. |
| Tiền điều kiện | H sở hữu J; matching worker đang chạy. |
| Dữ liệu đầu vào | `POST /api/v1/hr/jobs/{J}/matches/recalculate` với token HR sở hữu J. |
| Các bước | 1. Gọi endpoint recalculate. 2. Kiểm response. 3. Đọc trạng thái job bằng ID nhận được. |
| Kết quả mong đợi | HTTP `202`; body có ID, job ID và `QUEUED`; HR sở hữu đọc được status qua `GET /recalculate/{id}`. |
| Kết quả thực tế | `MatchingApiIntegrationTest.matchingEndpoints_withOwnerHr_shouldManageConfigAndReturnAnEmptyResultPage` pass. |
| Trạng thái | Pass — Quality gate 2026-09-12. |

## TC-MATCH-008 — Kỹ năng gộp vẫn được tính theo từng kỹ năng

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-008 |
| Chức năng / UC | UC matching và ranking; BR-03, BR-05 |
| Mục tiêu | Bảo đảm dữ liệu CV cũ có chuỗi kỹ năng gộp không làm điểm kỹ năng bằng 0 sai lệch. |
| Tiền điều kiện | JD demo yêu cầu `SQL` và `Python`; parsed resume `REVIEWED` có JSON skills cũ `"SQL, Excel, Python"`. |
| Các bước | Tính `MatchScoreCalculator` với semantic similarity demo. |
| Kết quả mong đợi | `SQL` và `Python` đều nằm trong `matchedSkills`, không có `missingSkills`, điểm kỹ năng là 100%; không thay đổi quyết định đơn. |
| Kết quả thực tế | `MatchScoreCalculatorTest.calculate_withLegacyGroupedSkills_shouldMatchEachAtomicRequiredSkill` pass. |
| Trạng thái | Pass — Round 2, 2026-09-08. |

## TC-MATCH-007 — Ranking hiển thị tên ứng viên cho HR sở hữu job

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-MATCH-007 |
| Chức năng / UC | UC matching và xếp hạng; BR-07 |
| Mục tiêu | Chỉ HR sở hữu job xem được `candidateFullName` trong ranking; tên là dữ liệu hiển thị, không đi vào input tính điểm. |
| Tiền điều kiện | H sở hữu J; candidate C có profile `fullName=Demo Candidate`, resume, application và match result demo của J. |
| Dữ liệu đầu vào | `GET /api/v1/hr/jobs/{J}/matches?page=0&size=10` với token H. |
| Các bước | 1. H gọi ranking. 2. Kiểm row của C. 3. Kiểm audit. 4. H2 không sở hữu J gọi cùng endpoint. |
| Kết quả mong đợi | H nhận `candidateId`, `applicationId`, `candidateFullName=Demo Candidate` và score; không có CV thô/email/số điện thoại; tạo một `MATCH_RESULTS_VIEWED`. H2 nhận `404` và không tạo audit event. |
| Kết quả thực tế | `MatchingApiIntegrationTest.matchingResults_withOwnerHr_shouldIncludeCandidateFullNameAndRecordAudit` và `MatchingDataRepositoryIntegrationTest.matchingStorage_shouldPersistPgvectorEmbeddingsAndRankedResult` pass. |
| Trạng thái | Pass — Quality gate 2026-09-12. |
