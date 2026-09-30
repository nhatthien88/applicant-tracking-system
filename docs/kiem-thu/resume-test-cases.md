# Test case — Resume parse và HR review

Phạm vi: upload PDF, giới hạn kích thước/số lượng, parse/retry, HR review, source trace, quyền xem CV và xóa mềm.

## Bằng chứng kiểm thử

Lượt kiểm thử chọn lọc kết thúc lúc **13:00:56 ngày 12/09/2026**,
trên source tại commit **`298a3ba`**.

Lệnh đã chạy từ thư mục gốc repository, dùng chung cho bốn tài liệu application, application-status, resume và matching:

```bash
cd src/hire-vn-be
mvn -B '-Dtest=Application*Test,Resume*Test,SkillListNormalizerTest,Matching*Test,MatchScoreCalculatorTest,ExperienceDurationCalculatorTest,DuplicateConflictConcurrencyIntegrationTest,CorsIntegrationTest' test
```

| Suite / phạm vi đã chạy                  | Tests  | Failures | Errors | Skipped |
| ---------------------------------------- | ------ | -------- | ------ | ------- |
| `ApplicationApiIntegrationTest`          | 17     | 0        | 0      | 0       |
| `MatchingRecalculationJobServiceTest`    | 2      | 0        | 0      | 0       |
| `ResumeApiIntegrationTest`               | 13     | 0        | 0      | 0       |
| `ResumeMultipartUploadIntegrationTest`   | 3      | 0        | 0      | 0       |
| `ResumeReviewApiIntegrationTest`         | 7      | 0        | 0      | 0       |
| `ResumeUploadConcurrencyIntegrationTest` | 1      | 0        | 0      | 0       |
| `ResumeExtractionResultMapperTest`       | 4      | 0        | 0      | 0       |
| `ResumeParseJobServiceTest`              | 13     | 0        | 0      | 0       |
| `ResumeParsingServiceTest`               | 6      | 0        | 0      | 0       |
| `ResumeReviewServiceTest`                | 6      | 0        | 0      | 0       |
| `ResumeServiceTest`                      | 12     | 0        | 0      | 0       |
| `ResumeTextExtractionServiceTest`        | 3      | 0        | 0      | 0       |
| `ResumeTextSanitizerTest`                | 2      | 0        | 0      | 0       |
| `ResumeParseJobWorkerTest`               | 7      | 0        | 0      | 0       |
| **Tổng**                                 | **96** | **0**    | **0**  | **0**   |

Maven trả `BUILD SUCCESS`,
Checkstyle có **0 violations**.
19 TC nghiệp vụ không tương đương 96 test method.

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
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                         |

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
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                |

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
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                      |

## TC-RES-004 — HR review giữ source trace và ghi audit

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-004                                                                                                                                                                                                                                                                                                                    |
| Chức năng / UC   | UC review parse; BR-03, BR-04                                                                                                                                                                                                                                                                                                 |
| Mục tiêu         | HR sửa dữ liệu trích xuất mà không mất source trace.                                                                                                                                                                                                                                                                          |
| Tiền điều kiện   | H sở hữu J; application A dùng parsed resume `PENDING_REVIEW`, version `0`.                                                                                                                                                                                                                                                   |
| Dữ liệu đầu vào  | `PATCH /api/v1/hr/jobs/{J}/applications/{A}/parsed-resume`, token H; body `{"version":0,"fullName":"Nguyen Van An Reviewed","email":"an.reviewed@example.com","phoneNumber":"0901234567","summary":"Reviewed summary","skills":["Java","Spring Boot"],"experiences":["Backend engineer"],"educations":["Computer Science"]}`. |
| Các bước         | 1. GET parsed resume. 2. PATCH review. 3. Kiểm data và audit.                                                                                                                                                                                                                                                                 |
| Kết quả mong đợi | HTTP `200`; version `1`, `reviewStatus="REVIEWED"`; source trace của full name, skill, company experience và school education không đổi; có audit view và review.                                                                                                                                                             |
| Kết quả thực tế  | `ResumeReviewApiIntegrationTest.reviewParsedResume_withOwnerHr_shouldKeepSourceTraceAndWriteAuditEvents` pass.                                                                                                                                                                                                                |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                     |

## TC-RES-005 — Chặn HR khác xem dữ liệu CV trích xuất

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
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                           |

## TC-RES-006 — Hoàn tất parse job tạo parsed resume

| Trường           | Nội dung                                                                                                                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-006                                                                                                                                                                         |
| Chức năng / UC   | UC trích xuất CV; BR-02, NC-03                                                                                                                                                     |
| Mục tiêu         | Chứng minh parse job chỉ hoàn tất sau khi lưu dữ liệu có cấu trúc.                                                                                                                 |
| Tiền điều kiện   | Resume R active; parse job P `PROCESSING`; repository và mapper được mock trong unit test.                                                                                         |
| Dữ liệu đầu vào  | Gọi `completeSuccessfully(parseJobId, rawText, extractionResult)`; rawText demo, extractionResult có các field null và danh sách rỗng; mapper mock trả ParsedResume đã chuẩn bị.   |
| Các bước         | 1. Chuẩn bị R/P. 2. Hoàn tất P với extraction result. 3. Kiểm P, R và parsed resume.                                                                                               |
| Kết quả mong đợi | Service trả thành công; P thành `SUCCEEDED`, R có `parsingStatus=SUCCESS`; gọi lưu ParsedResume và cập nhật job/resume.                                                            |
| Kết quả thực tế  | `ResumeParseJobServiceTest.completeSuccessfully_withProcessingJob_shouldSaveParsedResumeAndMarkSuccess` pass ở mức unit; không phải lượt gọi AI thật hay kiểm persist vào DB thật. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                          |

## TC-RES-007 — Loại NUL/control character khỏi text và dữ liệu trích xuất

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-007                                                                                                                                                                                                                                                                                                                                                       |
| Chức năng / UC   | UC trích xuất CV; BR-02, NC-03                                                                                                                                                                                                                                                                                                                                   |
| Mục tiêu         | Không để NUL/control character từ font icon làm PostgreSQL từ chối `raw_text` hoặc JSON kết quả AI.                                                                                                                                                                                                                                                              |
| Tiền điều kiện   | Unit test sanitizer/mapper có fixture text và JSON chứa ký tự điều khiển.                                                                                                                                                                                                                                                                                        |
| Dữ liệu đầu vào  | Chuỗi tiếng Việt, URL và JSON chứa NUL/control character trong key, value và source trace.                                                                                                                                                                                                                                                                       |
| Các bước         | 1. Gọi sanitizer cho text/JSON. 2. Gọi mapper với extraction fixture. 3. Kiểm raw text, JSON và source trace trên object kết quả.                                                                                                                                                                                                                                |
| Kết quả mong đợi | Giữ tiếng Việt, URL và cấu trúc JSON hợp lệ; loại NUL/control character không hợp lệ khỏi dữ liệu chuẩn bị lưu.                                                                                                                                                                                                                                                  |
| Kết quả thực tế  | `ResumeTextSanitizerTest.sanitize_withPdfControlCharacters_shouldKeepVietnameseAndRemoveNul`, `ResumeTextSanitizerTest.sanitizeJson_withUnsafeKeysAndValues_shouldPreserveJsonShape` và `ResumeExtractionResultMapperTest.toParsedResume_withUnsafePdfAndAiText_shouldSanitizePersistedValues` pass. Chưa phải kiểm thử PDF lỗi font qua toàn bộ pipeline và DB. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                                        |

## TC-RES-008 — Candidate retry parse CV thất bại

| Trường           | Nội dung                                                                                                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-RES-008                                                                                                                                                                                                   |
| Chức năng / UC   | UC trích xuất CV; BR-02, SE-05, SE-06, SE-16                                                                                                                                                                 |
| Mục tiêu         | Tạo attempt mới cho CV lỗi mà không sửa attempt cũ, kiểm ownership và audit an toàn.                                                                                                                         |
| Tiền điều kiện   | Candidate C sở hữu resume R active; attempt 1 của R `FAILED`.                                                                                                                                                |
| Dữ liệu đầu vào  | `POST /api/v1/candidate/resumes/{R}/parse/retry`; token C.                                                                                                                                                   |
| Các bước         | 1. Gọi retry. 2. Kiểm resume, hai parse job và audit. 3. Dùng token candidate khác gọi lại.                                                                                                                  |
| Kết quả mong đợi | HTTP `202`; attempt 2 `QUEUED`, attempt 1 vẫn `FAILED`, R thành `PENDING`; có audit không chứa CV/PII; token khác nhận `404`.                                                                                |
| Kết quả thực tế  | `ResumeApiIntegrationTest.retryResumeParsing_withOwnedFailedResume_shouldQueueNewAttemptAndWriteAudit` và `ResumeApiIntegrationTest.retryResumeParsing_withAnotherCandidateToken_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                    |

## TC-RES-009 — Chuẩn hóa kỹ năng và tự queue matching sau review

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-009                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Chức năng / UC   | UC trích xuất và HR review CV; BR-03, BR-04, BR-05                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Mục tiêu         | Tách kỹ năng AI/HR nhập gộp thành mục nguyên tử, giữ trace AI, rồi tự tạo hoặc dùng lại một matching job cho job tuyển dụng.                                                                                                                                                                                                                                                                                                                                                                            |
| Tiền điều kiện   | Fixture unit mapper/review có kỹ năng gộp; test queue chuẩn bị riêng tình huống chưa có hoặc đã có matching job active.                                                                                                                                                                                                                                                                                                                                                                                 |
| Dữ liệu đầu vào  | Extraction/review fixture có `skills: ["SQL, Excel, Python"]`; lời gọi `enqueueAfterResumeReview` dùng job/application đã chuẩn bị.                                                                                                                                                                                                                                                                                                                                                                     |
| Các bước         | 1. Chạy mapper/review service với kỹ năng gộp. 2. Kiểm từng skill và trace. 3. Trong unit queue riêng, gọi enqueue khi chưa có active job. 4. Gọi với fixture đã có active job.                                                                                                                                                                                                                                                                                                                         |
| Kết quả mong đợi | Skills thành `SQL`, `Excel`, `Python`; trace của từng mục vẫn trỏ nguồn AI ban đầu; lần review đầu queue job, lần sau dùng lại job đang `QUEUED`/`PROCESSING`.                                                                                                                                                                                                                                                                                                                                          |
| Kết quả thực tế  | `ResumeExtractionResultMapperTest.toParsedResume_withGroupedSkills_shouldPersistAtomicSkillsAndKeepSourceTrace`, `ResumeReviewServiceTest.reviewParsedResume_withGroupedSkills_shouldStoreAtomicSkills`, `MatchingRecalculationJobServiceTest.enqueueAfterResumeReview_withoutActiveJob_shouldQueueOneJob` và `MatchingRecalculationJobServiceTest.enqueueAfterResumeReview_withActiveJob_shouldReuseIt` pass. Đây là các unit test độc lập, chưa chứng minh worker matching chạy xong sau HTTP review. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

## TC-RES-010 — HR xem CV PDF của application thuộc job sở hữu

| Trường           | Nội dung                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-010                                                                                                                                           |
| Chức năng / UC   | UC HR xem CV gốc; NC-02, NC-08, BR-07                                                                                                                |
| Mục tiêu         | Stream đúng PDF gốc cho HR sở hữu job, không lộ storage key và có audit truy cập.                                                                    |
| Tiền điều kiện   | HR H sở hữu job J; application A thuộc J và dùng resume R.                                                                                           |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications/{A}/resume`; token H.                                                                                          |
| Các bước         | 1. H gọi endpoint. 2. Kiểm header và bytes PDF. 3. Kiểm audit.                                                                                       |
| Kết quả mong đợi | HTTP `200`; `Content-Type: application/pdf`; `Content-Disposition: inline`; bytes đúng tệp; audit `RESUME_VIEWED` chỉ chứa `applicationId`, `jobId`. |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.getApplicationResume_withOwnerHrToken_shouldStreamPdfAndWriteAudit` pass.                                             |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                            |

## TC-RES-011 — Chặn HR khác xem CV PDF

| Trường           | Nội dung                                                                                                                                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-011                                                                                                                                                                                                                                    |
| Chức năng / UC   | UC HR xem CV gốc; SE-05, SE-06, BR-07                                                                                                                                                                                                         |
| Mục tiêu         | Chặn IDOR: HR không sở hữu job không thể mở CV hoặc tạo audit truy cập.                                                                                                                                                                       |
| Tiền điều kiện   | HR H1 sở hữu job J/application A; HR H2 không sở hữu J.                                                                                                                                                                                       |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications/{A}/resume`; lần lượt token H2 và token candidate C.                                                                                                                                                    |
| Các bước         | 1. H2 gọi endpoint. 2. C gọi endpoint. 3. Kiểm response, storage mock và audit.                                                                                                                                                               |
| Kết quả mong đợi | H2 nhận HTTP `404`; C nhận HTTP `403`; không đọc storage và không có audit `RESUME_VIEWED`.                                                                                                                                                   |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.getApplicationResume_withAnotherHrToken_shouldReturnNotFoundWithoutStorageOrAudit` và `ApplicationApiIntegrationTest.getApplicationResume_withCandidateToken_shouldReturnForbiddenWithoutStorageOrAudit` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                     |

## TC-RES-012 — CV 2 MB và đúng 5 MB được nhận ở HTTP multipart layer

| Trường           | Nội dung                                                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-012                                                                                                                                                                                                           |
| Chức năng / UC   | UC upload CV; BR-02; multipart boundary                                                                                                                                                                              |
| Mục tiêu         | Khóa regression CV khoảng 2 MB bị từ chối, đồng thời xác nhận chính xác giới hạn business 5 MB là hợp lệ.                                                                                                            |
| Tiền điều kiện   | Candidate C đăng nhập, chưa có resume active; embedded servlet server chạy với `max-file-size=5MB`, `max-request-size=6MB`; parse worker tắt.                                                                        |
| Dữ liệu đầu vào  | HTTP multipart thật tới `POST /api/v1/candidate/resumes`; file PDF lần lượt 2 MiB và 5 MiB.                                                                                                                          |
| Các bước         | 1. Với fixture sạch cho từng kích thước, tạo PDF đủ số byte. 2. Gửi multipart qua HTTP thật. 3. Kiểm response, resume/parse job và số byte gửi tới storage mock.                                                     |
| Kết quả mong đợi | Mỗi request trả HTTP `201`; một resume và một parse job được tạo; storage upload nhận đúng số byte file.                                                                                                             |
| Kết quả thực tế  | `ResumeMultipartUploadIntegrationTest.uploadResume_withTwoMbPdf_shouldBeAccepted` và `ResumeMultipartUploadIntegrationTest.uploadResume_withExactlyFiveMbPdf_shouldBeAccepted` pass; storage mock, parse worker tắt. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                            |

## TC-RES-013 — CV lớn hơn 5 MB bị chặn trước storage và DB

| Trường           | Nội dung                                                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-013                                                                                                                                                                                      |
| Chức năng / UC   | UC upload CV; multipart size limit; error handling                                                                                                                                              |
| Mục tiêu         | Xác nhận servlet multipart parser từ chối file vượt 5 MB bằng response có chủ đích, không rơi về `500 Unexpected error`.                                                                        |
| Tiền điều kiện   | Candidate C đăng nhập; embedded servlet server chạy với limit 5 MiB/6 MiB; parse worker tắt.                                                                                                    |
| Dữ liệu đầu vào  | HTTP multipart thật tới `POST /api/v1/candidate/resumes`; part đặt tên PDF, chứa mảng byte dài `5 * 1024 * 1024 + 1` (5 MiB + 1 byte). Fixture kiểm giới hạn kích thước, không phải PDF hợp lệ. |
| Các bước         | 1. Gửi part vượt giới hạn. 2. Kiểm error response. 3. Kiểm không có resume/parse job và storage upload.                                                                                         |
| Kết quả mong đợi | HTTP `413`; `error.code=PAYLOAD_TOO_LARGE`, message `Resume file must not exceed 5MB`, path endpoint upload; không có resume, parse job hoặc storage upload.                                    |
| Kết quả thực tế  | `ResumeMultipartUploadIntegrationTest.uploadResume_withFileLargerThanFiveMb_shouldReturnPayloadTooLarge` pass.                                                                                  |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                       |

## TC-RES-014 — Chặn PDF giả và container PDF hỏng

| Trường           | Nội dung                                                                                                                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-014                                                                                                                                                                                                        |
| Chức năng / UC   | UC upload CV; SE-04                                                                                                                                                                                               |
| Mục tiêu         | Kiểm nội dung PDF trước khi lưu storage/DB.                                                                                                                                                                       |
| Tiền điều kiện   | Candidate có quyền upload, chưa đạt giới hạn CV.                                                                                                                                                                  |
| Dữ liệu đầu vào  | Multipart `POST /api/v1/candidate/resumes`; tên `.pdf`, MIME `application/pdf`, nhưng bytes không phải PDF hoặc container PDF hỏng.                                                                               |
| Các bước         | 1. Gửi từng fixture. 2. Kiểm response. 3. Kiểm storage và DB.                                                                                                                                                     |
| Kết quả mong đợi | HTTP `400`; không upload storage, không tạo resume/parse job.                                                                                                                                                     |
| Kết quả thực tế  | `ResumeApiIntegrationTest.uploadResume_withFakePdfBytes_shouldRejectBeforeStorageOrPersistence` và `ResumeApiIntegrationTest.uploadResume_withMalformedPdfContainer_shouldRejectBeforeStorageOrPersistence` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                         |

## TC-RES-015 — Nhận PDF hợp lệ không có text ở bước upload

| Trường           | Nội dung                                                                                                                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-015                                                                                                                                                                                                                                                 |
| Chức năng / UC   | UC upload và parse CV                                                                                                                                                                                                                                      |
| Mục tiêu         | Tách kiểm tra PDF hợp lệ khỏi bước trích text.                                                                                                                                                                                                             |
| Tiền điều kiện   | Candidate chưa đạt giới hạn CV; worker tắt trong API test.                                                                                                                                                                                                 |
| Dữ liệu đầu vào  | Multipart upload PDF hợp lệ nhưng trang không có text.                                                                                                                                                                                                     |
| Các bước         | 1. Upload PDF rỗng text. 2. Kiểm response và queue. 3. Đối chiếu unit trích text rỗng.                                                                                                                                                                     |
| Kết quả mong đợi | Upload trả `201` và queue parse; bước trích text rỗng ném ResumeTextExtractionException ở unit test riêng.                                                                                                                                                 |
| Kết quả thực tế  | `ResumeApiIntegrationTest.uploadResume_withValidEmptyPdf_shouldBeAcceptedWithoutTextExtraction` và `ResumeTextExtractionServiceTest.extractText_withBlankPdf_shouldThrowResumeTextExtractionException` pass. Chưa chạy nối tiếp hai bước bằng worker thật. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                  |

## TC-RES-016 — Hai request tranh slot CV cuối

| Trường           | Nội dung                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-016                                                                                                                      |
| Chức năng / UC   | UC upload CV                                                                                                                    |
| Mục tiêu         | Không vượt giới hạn 3 CV và dọn object của request thua.                                                                        |
| Tiền điều kiện   | C có hai resume active; storage mock đồng bộ hai upload.                                                                        |
| Dữ liệu đầu vào  | Hai request upload PDF của cùng C bắt đầu đồng thời.                                                                            |
| Các bước         | 1. Cho hai upload cùng tới storage. 2. Chờ hoàn tất. 3. Kiểm response, DB và object được xóa.                                   |
| Kết quả mong đợi | Một request `201`, một `400`; tổng 3 resume active, một parse job mới; object của request thua được xóa, object thắng được giữ. |
| Kết quả thực tế  | `ResumeUploadConcurrencyIntegrationTest.uploadResume_whenTwoRequestsRaceForLastSlot_shouldPersistOneAndDeleteLoserObject` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                       |

## TC-RES-017 — Chặn request review sai dữ liệu

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-017                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Chức năng / UC   | UC HR review CV; SE-04                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Mục tiêu         | Trả lỗi đầu vào rõ ràng và không xử lý review.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Tiền điều kiện   | H sở hữu J/A, parsed resume version 0 chưa review.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Dữ liệu đầu vào  | PATCH parsed-resume với version sai kiểu, JSON hỏng, phoneNumber dài hơn 20 ký tự; hoặc applicationId không phải số.                                                                                                                                                                                                                                                                                                                                                                           |
| Các bước         | 1. Chuẩn bị fixture sạch từng trường hợp. 2. Gửi request lỗi. 3. Kiểm HTTP/error và parsed resume/audit.                                                                                                                                                                                                                                                                                                                                                                                       |
| Kết quả mong đợi | HTTP `400`; lỗi JSON/version trả `REQUEST_MALFORMED`, phone/path trả `VALIDATION_FAILED`; không thay đổi review hoặc tạo audit.                                                                                                                                                                                                                                                                                                                                                                |
| Kết quả thực tế  | `ResumeReviewApiIntegrationTest.reviewParsedResume_withWrongVersionType_shouldReturnMalformedRequestWithoutSideEffects`, `ResumeReviewApiIntegrationTest.reviewParsedResume_withMalformedJson_shouldReturnMalformedRequestWithoutSideEffects`, `ResumeReviewApiIntegrationTest.reviewParsedResume_withPhoneNumberLongerThanDatabaseColumn_shouldFailValidation` và `ResumeReviewApiIntegrationTest.reviewParsedResume_withNonNumericPathVariable_shouldFailValidationWithoutSideEffects` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## TC-RES-018 — Chặn review dùng version cũ

| Trường           | Nội dung                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-RES-018                                                                                                                                 |
| Chức năng / UC   | UC HR review CV; optimistic locking                                                                                                        |
| Mục tiêu         | Không ghi đè dữ liệu review mới bằng snapshot cũ.                                                                                          |
| Tiền điều kiện   | Unit service có application thuộc HR và parsed resume version mới hơn request.                                                             |
| Dữ liệu đầu vào  | Request review hợp lệ về cấu trúc nhưng version đã cũ.                                                                                     |
| Các bước         | 1. Gọi review service. 2. Kiểm exception và các mock ghi dữ liệu/audit.                                                                    |
| Kết quả mong đợi | Ném conflict; không ghi parsed resume hoặc audit.                                                                                          |
| Kết quả thực tế  | `ResumeReviewServiceTest.reviewParsedResume_withStaleVersion_shouldRejectWithoutWriting` pass ở mức unit; không suy ra đã kiểm HTTP `409`. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                  |

## TC-RES-019 — Xóa mềm CV và chặn truy cập trái quyền

| Trường           | Nội dung                                                                                                                                                                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-RES-019                                                                                                                                                                                                                                                                                |
| Chức năng / UC   | UC candidate quản lý CV                                                                                                                                                                                                                                                                   |
| Mục tiêu         | Xóa CV thuộc candidate, dừng parse job đang chờ và không cho xóa CV người khác.                                                                                                                                                                                                           |
| Tiền điều kiện   | C sở hữu R active có parse job QUEUED; C2 không sở hữu R.                                                                                                                                                                                                                                 |
| Dữ liệu đầu vào  | `DELETE /api/v1/candidate/resumes/{R}` với token chủ sở hữu, người khác hoặc R đã xóa.                                                                                                                                                                                                    |
| Các bước         | 1. Kiểm từng fixture độc lập. 2. Xóa bằng chủ sở hữu. 3. Kiểm deletedAt và parse job. 4. Thử xóa bằng C2 hoặc xóa lại.                                                                                                                                                                    |
| Kết quả mong đợi | Chủ sở hữu nhận `204`, resume bị soft-delete, parse job QUEUED thành FAILED; người khác hoặc CV đã xóa nhận `404`.                                                                                                                                                                        |
| Kết quả thực tế  | `ResumeApiIntegrationTest.deleteResume_withOwnerToken_shouldSoftDeleteResumeAndFailQueuedParseJob`, `ResumeApiIntegrationTest.deleteResume_withAnotherCandidateToken_shouldReturnNotFound` và `ResumeApiIntegrationTest.deleteResume_whenResumeAlreadyDeleted_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                 |
