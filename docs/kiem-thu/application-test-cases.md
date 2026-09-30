# Test case — Application và truy cập PII

Phạm vi: ứng tuyển, chống nộp trùng, phân quyền candidate/HR và audit truy cập.

## Bằng chứng kiểm thử

Lượt kiểm thử chọn lọc kết thúc lúc **13:00:56 ngày 12/09/2026**,
trên source tại commit **`298a3ba`**.

Lệnh đã chạy từ thư mục gốc repository, dùng chung cho bốn tài liệu application, application-status, resume và matching:

```bash
cd src/hire-vn-be
mvn -B '-Dtest=Application*Test,Resume*Test,SkillListNormalizerTest,Matching*Test,MatchScoreCalculatorTest,ExperienceDurationCalculatorTest,DuplicateConflictConcurrencyIntegrationTest,CorsIntegrationTest' test
```

| Suite / phạm vi đã chạy                       | Tests  | Failures | Errors | Skipped |
| --------------------------------------------- | ------ | -------- | ------ | ------- |
| `ApplicationApiIntegrationTest`               | 17     | 0        | 0      | 0       |
| `ApplicationServiceTest`                      | 15     | 0        | 0      | 0       |
| `DuplicateConflictConcurrencyIntegrationTest` | 3      | 0        | 0      | 0       |
| **Tổng**                                      | **35** | **0**    | **0**  | **0**   |

Maven trả `BUILD SUCCESS`, Checkstyle có **0 violations**. 10 TC nghiệp vụ không tương đương 35 test method.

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
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                          |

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
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                             |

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
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                |

## TC-APP-004 — Candidate chỉ xem application của chính mình

| Trường           | Nội dung                                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-004                                                                                                                                                                                                                        |
| Chức năng / UC   | UC candidate theo dõi application; BR-07                                                                                                                                                                                          |
| Mục tiêu         | Chứng minh list và detail không lộ application của candidate khác.                                                                                                                                                                |
| Tiền điều kiện   | C có 2 application; C2 có 1 application.                                                                                                                                                                                          |
| Dữ liệu đầu vào  | `GET /api/v1/candidate/applications?page=0&size=10` và `GET /api/v1/candidate/applications/{applicationC2}` với token C.                                                                                                          |
| Các bước         | 1. Đăng nhập C. 2. Gọi list. 3. Gọi detail của C2.                                                                                                                                                                                |
| Kết quả mong đợi | List HTTP `200`, total `2`; detail HTTP `404`, không trả dữ liệu C2.                                                                                                                                                              |
| Kết quả thực tế  | Hai test `ApplicationApiIntegrationTest.getMyApplications_shouldReturnOnlyAuthenticatedCandidateApplications` và `ApplicationApiIntegrationTest.getMyApplicationDetail_forAnotherCandidateApplication_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                         |

## TC-APP-005 — HR xem danh sách application của job sở hữu có audit

| Trường           | Nội dung                                                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-005                                                                                                                                                                                                           |
| Chức năng / UC   | UC HR quản lý candidate; BR-07                                                                                                                                                                                       |
| Mục tiêu         | Chỉ HR sở hữu J được xem danh sách PII và truy cập phải được audit.                                                                                                                                                  |
| Tiền điều kiện   | H sở hữu J có 2 application; H2 không sở hữu J.                                                                                                                                                                      |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications?page=0&size=10`; lần 1 token H, lần 2 token H2.                                                                                                                                |
| Các bước         | 1. H gọi list. 2. Kiểm response/audit. 3. H2 gọi cùng URL.                                                                                                                                                           |
| Kết quả mong đợi | H nhận `200`, audit `JOB_APPLICATIONS_VIEWED` với `entityId=J`, metadata `returnedApplicationCount=2`; H2 nhận `404`.                                                                                                |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.getApplicationsByJob_withOwnerHrToken_shouldReturnOnlyRequestedJobApplications` và `ApplicationApiIntegrationTest.getApplicationsByJob_withAnotherHrToken_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                            |

## TC-APP-006 — HR xem chi tiết application có audit

| Trường           | Nội dung                                                                                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-006                                                                                                                                                                                                |
| Chức năng / UC   | UC HR xem hồ sơ ứng viên; BR-07                                                                                                                                                                           |
| Mục tiêu         | Audit truy cập PII chi tiết và chặn HR ngoài ownership.                                                                                                                                                   |
| Tiền điều kiện   | H sở hữu J và application A; H2 không sở hữu J.                                                                                                                                                           |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications/{A}` với token H rồi token H2.                                                                                                                                      |
| Các bước         | 1. H gọi detail. 2. Kiểm audit. 3. H2 gọi detail.                                                                                                                                                         |
| Kết quả mong đợi | H nhận `200` và audit `APPLICATION_VIEWED`, `entityId=A`, metadata `jobId=J`; H2 nhận `404`.                                                                                                              |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.getApplicationDetail_withOwnerHrToken_shouldReturnApplicationDetail` và `ApplicationApiIntegrationTest.getApplicationDetail_withAnotherHrToken_shouldReturnNotFound` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                 |

## TC-APP-015 — Hai request nộp cùng job đồng thời

| Trường           | Nội dung                                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-015                                                                                                                                                |
| Chức năng / UC   | UC tiếp nhận ứng viên và CV                                                                                                                               |
| Mục tiêu         | Giữ duy nhất một application cho cặp candidate/job khi có race.                                                                                           |
| Tiền điều kiện   | C có CV R active; J đang OPEN; chưa có application C/J.                                                                                                   |
| Dữ liệu đầu vào  | Hai request `POST /api/v1/candidate/jobs/{J}/applications`, token C, body `{"resumeId":R}`.                                                               |
| Các bước         | 1. Đồng bộ hai request để cùng bắt đầu. 2. Chờ cả hai hoàn tất. 3. Kiểm HTTP và DB.                                                                       |
| Kết quả mong đợi | Một request `201`, một request `409`; chỉ lưu một application C/J.                                                                                        |
| Kết quả thực tế  | `DuplicateConflictConcurrencyIntegrationTest.applyJob_concurrentlyForSameCandidateAndJob_shouldReturnOneCreatedOneConflictAndPersistOneApplication` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                 |

## TC-APP-016 — Chặn ứng tuyển job đã đóng

| Trường           | Nội dung                                                                            |
| ---------------- | ----------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-016                                                                          |
| Chức năng / UC   | UC tiếp nhận ứng viên và CV; BR-01                                                  |
| Mục tiêu         | Chỉ nhận ứng tuyển khi job đang mở.                                                 |
| Tiền điều kiện   | C có CV R; J đang `CLOSED`.                                                         |
| Dữ liệu đầu vào  | `POST /api/v1/candidate/jobs/{J}/applications`, token C, body `{"resumeId":R}`.     |
| Các bước         | 1. Gửi request. 2. Kiểm HTTP và số application.                                     |
| Kết quả mong đợi | HTTP `400`; không tạo application.                                                  |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.applyJob_withClosedJob_shouldReturnBadRequest` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                           |

## TC-APP-017 — Chặn request thiếu resumeId

| Trường           | Nội dung                                                                              |
| ---------------- | ------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-017                                                                            |
| Chức năng / UC   | UC tiếp nhận ứng viên và CV; SE-04                                                    |
| Mục tiêu         | Validate trường CV bắt buộc.                                                          |
| Tiền điều kiện   | C đăng nhập; J đang OPEN.                                                             |
| Dữ liệu đầu vào  | `POST /api/v1/candidate/jobs/{J}/applications`, token C, body `{}`.                   |
| Các bước         | 1. Gửi request thiếu resumeId. 2. Kiểm response và DB.                                |
| Kết quả mong đợi | HTTP `400`; không tạo application.                                                    |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.applyJob_withoutResumeId_shouldReturnBadRequest` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                             |

## TC-APP-018 — Chặn HR ứng tuyển bằng endpoint candidate

| Trường           | Nội dung                                                                         |
| ---------------- | -------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-018                                                                       |
| Chức năng / UC   | UC tiếp nhận ứng viên và CV; SE-05                                               |
| Mục tiêu         | Áp dụng quyền theo role.                                                         |
| Tiền điều kiện   | Có token HR và job J đang OPEN.                                                  |
| Dữ liệu đầu vào  | `POST /api/v1/candidate/jobs/{J}/applications`, token HR, body có resumeId.      |
| Các bước         | 1. Gửi request bằng token HR. 2. Kiểm HTTP và DB.                                |
| Kết quả mong đợi | HTTP `403`; không tạo application.                                               |
| Kết quả thực tế  | `ApplicationApiIntegrationTest.applyJob_withHrToken_shouldReturnForbidden` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                        |
