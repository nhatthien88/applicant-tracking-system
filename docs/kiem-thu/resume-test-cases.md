# Test case — Resume parse và HR review

Kỹ thuật: phân vùng tương đương, ownership và trạng thái review. Bằng chứng Pass: Round 1,
2026-09-05,.

## TC-RES-001 — Candidate upload PDF hợp lệ

| Trường           | Nội dung                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-001                                                                                                        |
| Chức năng / UC   | UC upload CV; BR-02                                                                                               |
| Mục tiêu         | Lưu metadata resume và xếp parse job.                                                                             |
| Tiền điều kiện   | Candidate C đăng nhập, có ít hơn 3 resume active.                                                                 |
| Dữ liệu đầu vào  | Multipart `POST /api/v1/candidate/resumes`; token C; file `candidate-resume.pdf`, content type `application/pdf`. |
| Các bước         | 1. Upload file. 2. Kiểm response. 3. Kiểm resume và parse job.                                                    |
| Kết quả mong đợi | HTTP `201`; resume `parsingStatus="PENDING"`; một parse job `QUEUED` được tạo.                                    |
| Kết quả thực tế  | `ResumeApiIntegrationTest.uploadResume_withValidPdf_shouldCreateResumeAndQueueParseJob` pass.                     |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                             |

## TC-RES-002 — Chặn file không phải PDF

| Trường           | Nội dung                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-002                                                                               |
| Chức năng / UC   | UC upload CV; SE-04                                                                      |
| Mục tiêu         | Chỉ nhận định dạng PDF đã hỗ trợ.                                                        |
| Tiền điều kiện   | Candidate C đăng nhập.                                                                   |
| Dữ liệu đầu vào  | Multipart `POST /api/v1/candidate/resumes`; token C; `resume.txt`, `text/plain`.         |
| Các bước         | 1. Upload file. 2. Kiểm response và database.                                            |
| Kết quả mong đợi | HTTP `400`; message `Only PDF resume files are allowed`; không tạo resume/parse job.     |
| Kết quả thực tế  | `ResumeApiIntegrationTest.uploadResume_withInvalidFileType_shouldReturnBadRequest` pass. |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                    |

## TC-RES-003 — Chặn resume thứ tư

| Trường           | Nội dung                                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-003                                                                                                     |
| Chức năng / UC   | UC upload CV                                                                                                   |
| Mục tiêu         | Giữ giới hạn tối đa 3 resume active mỗi candidate.                                                             |
| Tiền điều kiện   | C có đúng ba resume active.                                                                                    |
| Dữ liệu đầu vào  | Multipart upload `resume-4.pdf` với token C.                                                                   |
| Các bước         | 1. Upload file thứ tư. 2. Đếm resume và parse job.                                                             |
| Kết quả mong đợi | HTTP `400`; message `Candidate can upload up to 3 resumes`; còn đúng ba resume, không có parse job mới.        |
| Kết quả thực tế  | `ResumeApiIntegrationTest.uploadResume_whenCandidateAlreadyHasThreeActiveResumes_shouldReturnBadRequest` pass. |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                          |

## TC-RES-004 — HR review giữ source trace và ghi audit

| Trường           | Nội dung                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-004                                                                                                                                                 |
| Chức năng / UC   | UC review parse; BR-03, BR-04                                                                                                                              |
| Mục tiêu         | HR sửa dữ liệu trích xuất mà không mất source trace.                                                                                                       |
| Tiền điều kiện   | H sở hữu J; application A dùng parsed resume `PENDING_REVIEW`, version `0`.                                                                                |
| Dữ liệu đầu vào  | `PATCH /api/v1/hr/jobs/{J}/applications/{A}/parsed-resume`; token H; body version `0`, fullName `Nguyen Van An Reviewed`, skills `["Java","Spring Boot"]`. |
| Các bước         | 1. GET parsed resume. 2. PATCH review. 3. Kiểm data và audit.                                                                                              |
| Kết quả mong đợi | HTTP `200`; version `1`, `reviewStatus="REVIEWED"`; source trace của full name, skill, company experience và school education không đổi; có audit view và review. |
| Kết quả thực tế  | `ResumeReviewApiIntegrationTest.reviewParsedResume_withOwnerHr_shouldKeepSourceTraceAndWriteAuditEvents` pass.                                             |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                                                                      |

## TC-RES-005 — Chặn HR không sở hữu application review CV

| Trường           | Nội dung                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-005                                                                                                          |
| Chức năng / UC   | UC review parse; SE-06                                                                                              |
| Mục tiêu         | Không lộ parsed resume và không tạo audit khi HR không sở hữu J.                                                    |
| Tiền điều kiện   | H sở hữu J/A; H2 không sở hữu J.                                                                                    |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications/{A}/parsed-resume` với token H2.                                              |
| Các bước         | 1. H2 gọi endpoint. 2. Kiểm response và audit.                                                                      |
| Kết quả mong đợi | HTTP `404`; audit count không tăng.                                                                                 |
| Kết quả thực tế  | `ResumeReviewApiIntegrationTest.getParsedResumeForReview_withAnotherHr_shouldReturnNotFoundWithoutAuditEvent` pass. |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                               |

## TC-RES-006 — Hoàn tất parse job tạo parsed resume

| Trường           | Nội dung                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-006                                                                                                                                |
| Chức năng / UC   | UC trích xuất CV; BR-02, NC-03                                                                                                            |
| Mục tiêu         | Chứng minh parse job chỉ hoàn tất sau khi lưu dữ liệu có cấu trúc.                                                                        |
| Tiền điều kiện   | Resume R đang active; parse job P trạng thái `PROCESSING`; extraction result hợp lệ từ fake AI client.                                    |
| Dữ liệu đầu vào  | Gọi service `completeSuccessfully(P, extractionResult)` trong test; extraction result demo có full name, skills, experiences, educations. |
| Các bước         | 1. Chuẩn bị R/P. 2. Hoàn tất P với extraction result. 3. Kiểm P, R và parsed resume.                                                      |
| Kết quả mong đợi | P thành `COMPLETED`; R parse thành công; có một `ParsedResume` với dữ liệu đã trích xuất.                                                 |
| Kết quả thực tế  | `ResumeParseJobServiceTest.completeSuccessfully_withProcessingJob_shouldSaveParsedResumeAndMarkSuccess` pass.                             |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                                                     |

## TC-RES-007 — PDF có glyph không ánh xạ Unicode vẫn được trích xuất

| Trường           | Nội dung                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-007                                                                                                                              |
| Chức năng / UC   | UC trích xuất CV; BR-02, NC-03                                                                                                          |
| Mục tiêu         | Không để NUL/control character từ font icon làm PostgreSQL từ chối `raw_text` hoặc JSON kết quả AI.                                   |
| Tiền điều kiện   | Parse job P đang `PROCESSING`; fake PDF/AI trả text có NUL hoặc control character.                                                     |
| Các bước         | 1. Trích text. 2. Chuẩn hóa trước AI/lưu DB. 3. Kiểm `ParsedResume` và source trace.                                                  |
| Kết quả mong đợi | P hoàn tất `SUCCEEDED`; text tiếng Việt/URL hợp lệ được giữ; không còn NUL trong `raw_text`, field trích xuất hoặc JSONB.              |
| Kết quả thực tế  | `ResumeTextSanitizerTest` và `ResumeExtractionResultMapperTest.toParsedResume_withUnsafePdfAndAiText_shouldSanitizePersistedValues`. |
| Trạng thái       | Pass — Round 2, 2026-09-08.                                                                                                            |

## TC-RES-008 — Candidate retry parse CV thất bại

| Trường           | Nội dung                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-008                                                                                                                               |
| Chức năng / UC   | UC trích xuất CV; BR-02, SE-05, SE-06, SE-16                                                                                            |
| Mục tiêu         | Tạo attempt mới cho CV lỗi mà không sửa attempt cũ, kiểm ownership và audit an toàn.                                                    |
| Tiền điều kiện   | Candidate C sở hữu resume R active; attempt 1 của R `FAILED`.                                                                           |
| Dữ liệu đầu vào  | `POST /api/v1/candidate/resumes/{R}/parse/retry`; token C.                                                                              |
| Các bước         | 1. Gọi retry. 2. Kiểm resume, hai parse job và audit. 3. Dùng token candidate khác gọi lại.                                           |
| Kết quả mong đợi | HTTP `202`; attempt 2 `QUEUED`, attempt 1 vẫn `FAILED`, R thành `PENDING`; có audit không chứa CV/PII; token khác nhận `404`.          |
| Kết quả thực tế  | `ResumeApiIntegrationTest.retryResumeParsing_withOwnedFailedResume_shouldQueueNewAttemptAndWriteAudit` và ownership test.             |
| Trạng thái       | Pass — Round 2, 2026-09-08.                                                                                                            |

## TC-RES-009 — Chuẩn hóa kỹ năng và tự queue matching sau review

| Trường           | Nội dung |
| ---------------- | -------- |
| Mã TC            | TC-RES-009 |
| Chức năng / UC   | UC trích xuất và HR review CV; BR-03, BR-04, BR-05 |
| Mục tiêu         | Tách kỹ năng AI/HR nhập gộp thành mục nguyên tử, giữ trace AI, rồi tự tạo hoặc dùng lại một matching job cho job tuyển dụng. |
| Tiền điều kiện   | Parsed resume của CV demo có kỹ năng `"SQL, Excel, Python"`; H sở hữu job J và application A. |
| Dữ liệu đầu vào  | AI extraction hoặc request review có `skills: ["SQL, Excel, Python"]`. |
| Các bước         | 1. Lưu extraction/review. 2. Kiểm JSON skills. 3. Xác nhận response review có matching job active. 4. Review thêm một CV cùng J khi job còn active. |
| Kết quả mong đợi | Skills thành `SQL`, `Excel`, `Python`; trace của từng mục vẫn trỏ nguồn AI ban đầu; lần review đầu queue job, lần sau dùng lại job đang `QUEUED`/`PROCESSING`. |
| Kết quả thực tế  | `ResumeExtractionResultMapperTest.toParsedResume_withGroupedSkills_shouldPersistAtomicSkillsAndKeepSourceTrace`, `ResumeReviewServiceTest.reviewParsedResume_withGroupedSkills_shouldNormalizeBeforeQueueingMatching`, `MatchingRecalculationJobServiceTest` pass. |
| Trạng thái       | Pass — Round 2, 2026-09-08. |

## TC-RES-010 — HR xem CV PDF của application thuộc job sở hữu

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-RES-010 |
| Chức năng / UC | UC HR xem CV gốc; NC-02, NC-11, BR-07 |
| Mục tiêu | Stream đúng PDF gốc cho HR sở hữu job, không lộ storage key và có audit truy cập. |
| Tiền điều kiện | HR H sở hữu job J; application A thuộc J và dùng resume R. |
| Dữ liệu đầu vào | `GET /api/v1/hr/jobs/{J}/applications/{A}/resume`; token H. |
| Các bước | 1. H gọi endpoint. 2. Kiểm header và bytes PDF. 3. Kiểm audit. |
| Kết quả mong đợi | HTTP `200`; `Content-Type: application/pdf`; `Content-Disposition: inline`; bytes đúng tệp; audit `RESUME_VIEWED` chỉ chứa `applicationId`, `jobId`. |
| Kết quả thực tế | `ApplicationApiIntegrationTest.getApplicationResume_withOwnerHrToken_shouldStreamPdfAndWriteAudit` pass. |
| Trạng thái | Pass — Round 2, 2026-09-12. |

## TC-RES-011 — Chặn HR khác xem CV PDF

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-RES-011 |
| Chức năng / UC | UC HR xem CV gốc; SE-05, SE-06, BR-07 |
| Mục tiêu | Chặn IDOR: HR không sở hữu job không thể mở CV hoặc tạo audit truy cập. |
| Tiền điều kiện | HR H1 sở hữu job J/application A; HR H2 không sở hữu J. |
| Dữ liệu đầu vào | `GET /api/v1/hr/jobs/{J}/applications/{A}/resume`; lần lượt token H2 và token candidate C. |
| Các bước | 1. H2 gọi endpoint. 2. C gọi endpoint. 3. Kiểm response, storage mock và audit. |
| Kết quả mong đợi | H2 nhận HTTP `404`; C nhận HTTP `403`; không đọc storage và không có audit `RESUME_VIEWED`. |
| Kết quả thực tế | `ApplicationApiIntegrationTest.getApplicationResume_withAnotherHrToken_shouldReturnNotFoundWithoutStorageOrAudit` và candidate-token test pass. |
| Trạng thái | Pass — Round 2, 2026-09-12. |

## TC-RES-012 — CV 2 MB và đúng 5 MB được nhận ở HTTP multipart layer

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-RES-012 |
| Chức năng / UC | UC upload CV; BR-02; multipart boundary |
| Mục tiêu | Khóa regression CV khoảng 2 MB bị từ chối, đồng thời xác nhận chính xác giới hạn business 5 MB là hợp lệ. |
| Tiền điều kiện | Candidate C đăng nhập, chưa có resume active; embedded servlet server chạy với `max-file-size=5MB`, `max-request-size=6MB`; parse worker tắt. |
| Dữ liệu đầu vào | HTTP multipart thật tới `POST /api/v1/candidate/resumes`; file PDF lần lượt 2 MiB và 5 MiB. |
| Kết quả mong đợi | Mỗi request trả HTTP `201`; một resume và một parse job được tạo; storage upload nhận đúng số byte file. |
| Kết quả thực tế | `ResumeMultipartUploadIntegrationTest.uploadResume_withTwoMbPdf_shouldBeAccepted` và `uploadResume_withExactlyFiveMbPdf_shouldBeAccepted` pass. |
| Trạng thái | Pass — Round 5, 2026-09-19. |

## TC-RES-013 — CV lớn hơn 5 MB bị chặn trước storage và DB

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-RES-013 |
| Chức năng / UC | UC upload CV; multipart size limit; error handling |
| Mục tiêu | Xác nhận servlet multipart parser từ chối file vượt 5 MB bằng response có chủ đích, không rơi về `500 Unexpected error`. |
| Tiền điều kiện | Candidate C đăng nhập; embedded servlet server chạy với limit 5 MiB/6 MiB; parse worker tắt. |
| Dữ liệu đầu vào | HTTP multipart thật tới `POST /api/v1/candidate/resumes`; PDF 5 MiB + 1 byte. |
| Kết quả mong đợi | HTTP `413`; `error.code=PAYLOAD_TOO_LARGE`, message `Resume file must not exceed 5MB`, path endpoint upload; không có resume, parse job hoặc storage upload. |
| Kết quả thực tế | `ResumeMultipartUploadIntegrationTest.uploadResume_withFileLargerThanFiveMb_shouldReturnPayloadTooLarge` pass. |
| Trạng thái | Pass — Round 5, 2026-09-19. |
