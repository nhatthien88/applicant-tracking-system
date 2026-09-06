# Test case — Application và truy cập PII

Alias lịch sử: `APP-01..04`. Mã chuẩn hiện hành là `TC-APP-*`. Kỹ thuật: phân vùng tương
đương, phân quyền theo role và ownership. Bằng chứng Pass: Round 1, 2026-09-05.
## TC-APP-001 — Candidate nộp vào job đang mở bằng CV của mình

| Trường           | Nội dung                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-APP-001                                                                                                         |
| Chức năng / UC   | UC tiếp nhận ứng viên và CV; BR-01                                                                                 |
| Mục tiêu         | Chứng minh application luôn gắn candidate, job và resume do candidate sở hữu.                                      |
| Tiền điều kiện   | Candidate C có resume R đang active; HR H có job J trạng thái `OPEN`.                                              |
| Dữ liệu đầu vào  | `POST /api/v1/candidate/jobs/{J}/applications`; header `Authorization: Bearer <C_TOKEN>`; body `{"resumeId": R}`.  |
| Các bước         | 1. Đăng nhập C. 2. Gửi request. 3. Kiểm response và database.                                                      |
| Kết quả mong đợi | HTTP `201`; response có `candidate.id=C`, `job.id=J`, `resume.id=R`, `status="PENDING"`; tạo đúng một application. |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.applyJob_withOwnedResumeAndOpenJob_shouldCreatePendingApplication` pass.            |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                              |

## TC-APP-002 — Chặn CV thuộc candidate khác

| Trường           | Nội dung                                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-002                                                                                            |
| Chức năng / UC   | UC tiếp nhận ứng viên và CV; SE-06                                                                    |
| Mục tiêu         | Không cho C dùng resume R của candidate khác để nộp.                                                  |
| Tiền điều kiện   | C và C2 tồn tại; R thuộc C2; J đang `OPEN`.                                                           |
| Dữ liệu đầu vào  | `POST /api/v1/candidate/jobs/{J}/applications`, token C, body `{"resumeId": R}`.                      |
| Các bước         | 1. Đăng nhập C. 2. Gửi request với R của C2. 3. Kiểm database.                                        |
| Kết quả mong đợi | HTTP `404`; không tạo application và không lộ ownership của R.                                        |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.applyJob_withResumeOwnedByAnotherCandidate_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                 |

## TC-APP-003 — Chặn nộp trùng cùng job

| Trường           | Nội dung                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-003                                                                               |
| Chức năng / UC   | UC tiếp nhận ứng viên và CV                                                              |
| Mục tiêu         | Ngăn duplicate application cho cùng candidate/job.                                       |
| Tiền điều kiện   | C đã có application với J bằng R; J đang `OPEN`.                                         |
| Dữ liệu đầu vào  | Lặp lại `POST /api/v1/candidate/jobs/{J}/applications`, token C, body `{"resumeId": R}`. |
| Các bước         | 1. Đăng nhập C. 2. Gửi request lần hai. 3. Đếm application.                              |
| Kết quả mong đợi | HTTP `409`; số application cho cặp C/J vẫn là một.                                       |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.applyJob_whenAlreadyApplied_shouldReturnConflict` pass.   |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                    |

## TC-APP-004 — Candidate chỉ xem application của chính mình

| Trường           | Nội dung                                                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-004                                                                                                                                                            |
| Chức năng / UC   | UC candidate theo dõi application; BR-07                                                                                                                              |
| Mục tiêu         | Chứng minh list và detail không lộ application của candidate khác.                                                                                                    |
| Tiền điều kiện   | C có 2 application; C2 có 1 application.                                                                                                                              |
| Dữ liệu đầu vào  | `GET /api/v1/candidate/applications?page=0&size=10` và `GET /api/v1/candidate/applications/{applicationC2}` với token C.                                              |
| Các bước         | 1. Đăng nhập C. 2. Gọi list. 3. Gọi detail của C2.                                                                                                                    |
| Kết quả mong đợi | List HTTP `200`, total `2`; detail HTTP `404`, không trả dữ liệu C2.                                                                                                  |
| Kết quả thực tế  | Hai test `getMyApplications_shouldReturnOnlyAuthenticatedCandidateApplications` và `getMyApplicationDetail_forAnotherCandidateApplication_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                                                                                 |

## TC-APP-005 — HR xem danh sách application của job sở hữu có audit

| Trường           | Nội dung                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-005                                                                                                                                               |
| Chức năng / UC   | UC HR quản lý candidate; BR-07                                                                                                                           |
| Mục tiêu         | Chỉ HR sở hữu J được xem danh sách PII và truy cập phải được audit.                                                                                      |
| Tiền điều kiện   | H sở hữu J có 2 application; H2 không sở hữu J.                                                                                                          |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications?page=0&size=10`; lần 1 token H, lần 2 token H2.                                                                    |
| Các bước         | 1. H gọi list. 2. Kiểm response/audit. 3. H2 gọi cùng URL.                                                                                               |
| Kết quả mong đợi | H nhận `200`, audit `JOB_APPLICATIONS_VIEWED` với `entityId=J`, metadata `returnedApplicationCount=2`; H2 nhận `404`.                                    |
| Kết quả thực tế  | `getApplicationsByJob_withOwnerHrToken_shouldReturnOnlyRequestedJobApplications` và `getApplicationsByJob_withAnotherHrToken_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                                                                    |

## TC-APP-006 — HR xem chi tiết application có audit

| Trường           | Nội dung                                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-006                                                                                                                                    |
| Chức năng / UC   | UC HR xem hồ sơ ứng viên; BR-07                                                                                                               |
| Mục tiêu         | Audit truy cập PII chi tiết và chặn HR ngoài ownership.                                                                                       |
| Tiền điều kiện   | H sở hữu J và application A; H2 không sở hữu J.                                                                                               |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications/{A}` với token H rồi token H2.                                                                          |
| Các bước         | 1. H gọi detail. 2. Kiểm audit. 3. H2 gọi detail.                                                                                             |
| Kết quả mong đợi | H nhận `200` và audit `APPLICATION_VIEWED`, `entityId=A`, metadata `jobId=J`; H2 nhận `404`.                                                  |
| Kết quả thực tế  | `getApplicationDetail_withOwnerHrToken_shouldReturnApplicationDetail` và `getApplicationDetail_withAnotherHrToken_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                                                         |
