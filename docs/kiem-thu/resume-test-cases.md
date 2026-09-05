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
| Kết quả mong đợi | HTTP `200`; version `1`, `reviewStatus="REVIEWED"`; `extractionResult.fullName.sourceText` không đổi; có audit view và review.                             |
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
