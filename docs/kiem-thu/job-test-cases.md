# Test case — Job và vòng đời tin tuyển dụng

Phạm vi: khách xem job `OPEN`; HR tạo, xem, sửa và thay đổi trạng thái job sở hữu.
Vòng đời cho phép `DRAFT → OPEN`, `OPEN ↔ PAUSED` và đóng từ `DRAFT`, `OPEN` hoặc `PAUSED`.
`CLOSED` là trạng thái kết thúc.

## Bằng chứng kiểm thử

Lượt kiểm thử job lúc **12:53:07 ngày 12/09/2026**,
trên source tại commit **`298a3ba`**.

Lệnh chạy test từ thư mục gốc repository:

```bash
cd src/hire-vn-be
mvn -B '-Dtest=JobServiceTest,JobApiIntegrationTest' test
```

| Suite / phạm vi đã chạy | Tests  | Failures | Errors | Skipped |
| ----------------------- | ------ | -------- | ------ | ------- |
| `JobServiceTest`        | 14     | 0        | 0      | 0       |
| `JobApiIntegrationTest` | 14     | 0        | 0      | 0       |
| **Tổng**                | **28** | **0**    | **0**  | **0**   |

Maven trả `BUILD SUCCESS`, Checkstyle có **0 violations**. 12 TC nghiệp vụ không tương đương 28 test method,
một TC có thể dùng nhiều method làm bằng chứng.

## TC-JOB-000 — Khách xem được job đang mở, nhưng không truy cập nghiệp vụ Candidate

| Trường           | Nội dung                                                                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-000                                                                                                                                                                                                                                  |
| Chức năng / UC   | UC - Khách tra cứu tin tuyển dụng                                                                                                                                                                                                           |
| Mục tiêu         | Cho phép người chưa đăng nhập xem job `OPEN`, nhưng không làm lộ upload CV hoặc nộp đơn.                                                                                                                                                    |
| Tiền điều kiện   | Có một job `OPEN` trong hệ thống. Không gửi header `Authorization`.                                                                                                                                                                         |
| Dữ liệu đầu vào  | `GET /api/v1/candidate/jobs`, `GET /api/v1/candidate/jobs/{openJobId}`, `GET /api/v1/candidate/resumes`, `POST /api/v1/candidate/jobs/{openJobId}/applications`.                                                                            |
| Các bước         | 1. Gọi hai API đọc job. 2. Gọi API CV và API nộp đơn không token.                                                                                                                                                                           |
| Kết quả mong đợi | Hai API đọc trả `200`; API CV và nộp đơn trả `401 UNAUTHENTICATED`.                                                                                                                                                                         |
| Kết quả thực tế  | Đạt qua `JobApiIntegrationTest.getAllOpenJobs_withoutAuthentication_shouldReturnOnlyOpenJobs`, `getJobDetail_withOpenJobWithoutAuthentication_shouldReturnJob` và `candidateOwnedEndpoints_withoutAuthentication_shouldRemainUnauthorized`. |
| Trạng thái       | Pass — kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                                                                                                               |

## TC-JOB-001 — HR tạo tin tuyển dụng thành công

| Trường           | Nội dung                                                                                                                                                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-001                                                                                                                                                                                                                                                            |
| Chức năng / UC   | UC - HR tạo tin tuyển dụng                                                                                                                                                                                                                                            |
| Mục tiêu         | Chứng minh HR đang hoạt động tạo được tin tuyển dụng mới.                                                                                                                                                                                                             |
| Tiền điều kiện   | Đã đăng nhập bằng tài khoản role HR đang hoạt động; có access token hợp lệ.                                                                                                                                                                                           |
| Dữ liệu đầu vào  | `POST /api/v1/hr/jobs`; token HR; body `{"title":"Backend Java Developer","description":"Build and maintain backend services.","requirements":"Java, Spring Boot, PostgreSQL.","benefits":"Health insurance","location":"Ho Chi Minh City","deadline":"2099-12-31"}`. |
| Các bước         | 1. Gửi request tạo tin tuyển dụng với dữ liệu đầu vào. 2. Đọc HTTP status code. 3. Kiểm tra body response. 4. Kiểm tra bản ghi mới trong bảng `jobs`.                                                                                                                 |
| Kết quả mong đợi | HTTP `201`; response có `hrId` đúng, `title="Backend Java Developer"`, `jobStatus=DRAFT`, `deadline=2099-12-31`; bản ghi trong `jobs` có cùng HR, title, status và deadline.                                                                                          |
| Kết quả thực tế  | Đạt qua `JobApiIntegrationTest.createJob_withActiveHrToken_shouldCreateDraftJob`.                                                                                                                                                                                     |
| Trạng thái       | Pass — kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                         |

## TC-JOB-002 — Chặn tạo tin khi thiếu tiêu đề và deadline

| Trường           | Nội dung                                                                                                                                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-002                                                                                                                                                                                                                                          |
| Chức năng / UC   | UC - HR tạo tin tuyển dụng                                                                                                                                                                                                                          |
| Mục tiêu         | Chứng minh hệ thống validate dữ liệu bắt buộc phía server.                                                                                                                                                                                          |
| Tiền điều kiện   | Đã đăng nhập bằng tài khoản role HR đang hoạt động; có access token hợp lệ.                                                                                                                                                                         |
| Dữ liệu đầu vào  | `POST /api/v1/hr/jobs`; token HR; body `{"title":"","description":"Build backend services.","requirements":"Java and Spring Boot.","benefits":null,"location":"Ho Chi Minh City","deadline":null}`.                                                 |
| Các bước         | 1. Gửi request với title rỗng và deadline null. 2. Kiểm HTTP status và contract lỗi. 3. Kiểm database không tạo job.                                                                                                                                |
| Kết quả mong đợi | HTTP `400`; `status=400`, `error.code=VALIDATION_FAILED`, `error.message="Validation failed"`, `path=/api/v1/hr/jobs`; `error.details` có field `title` và `deadline` với issue tương ứng; không tạo job.                                           |
| Kết quả thực tế  | `JobApiIntegrationTest.createJob_withInvalidRequest_shouldReturnBadRequest` xác nhận status, code, message không rỗng, path và số job bằng 0. Message chính xác và từng mục details đã đối chiếu DTO/handler nhưng chưa được test assert trực tiếp. |
| Trạng thái       | Pass phần assertion hiện có — kiểm thử job chọn lọc ngày 12/09/2026; còn thiếu assertion message/details.                                                                                                                                           |

## TC-JOB-003 — Candidate không được tạo tin tuyển dụng

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-003                                                                                                                                                                                                                                                                                                                                         |
| Chức năng / UC   | UC - HR tạo tin tuyển dụng                                                                                                                                                                                                                                                                                                                         |
| Mục tiêu         | Chứng minh role Candidate không có quyền gọi API tạo tin tuyển dụng.                                                                                                                                                                                                                                                                               |
| Tiền điều kiện   | Đã đăng nhập bằng tài khoản role Candidate; có access token hợp lệ.                                                                                                                                                                                                                                                                                |
| Dữ liệu đầu vào  | Method: `POST`; URL: `/api/v1/hr/jobs`; Header: `Authorization: Bearer <CANDIDATE_TOKEN>`, `Content-Type: application/json`; Body: `{"title":"Backend Developer","description":"Build ATS backend services","requirements":"Java, Spring Boot, PostgreSQL","benefits":"Competitive salary","location":"Ho Chi Minh City","deadline":"2099-12-31"}` |
| Các bước         | 1. Gửi request tạo tin tuyển dụng bằng token Candidate. 2. Đọc HTTP status code. 3. Kiểm tra body lỗi. 4. Kiểm tra không có bản ghi mới trong bảng `jobs`.                                                                                                                                                                                         |
| Kết quả mong đợi | HTTP `403`; bảng `jobs` không tạo bản ghi mới.                                                                                                                                                                                                                                                                                                     |
| Kết quả thực tế  | Đạt qua `JobApiIntegrationTest.createJob_withCandidateToken_shouldReturnForbidden`.                                                                                                                                                                                                                                                                |
| Trạng thái       | Pass — kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                      |

## TC-JOB-004 — HR sửa nội dung của job chưa đóng

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-004                                                                                                                                                                                                                                                                                                    |
| Chức năng / UC   | UC - HR quản lý tin tuyển dụng                                                                                                                                                                                                                                                                                |
| Mục tiêu         | Kiểm cập nhật nội dung job DRAFT do HR sở hữu.                                                                                                                                                                                                                                                                |
| Tiền điều kiện   | HR sở hữu job `DRAFT`, version `0`; title ban đầu khác title trong request.                                                                                                                                                                                                                                   |
| Dữ liệu đầu vào  | `PUT /api/v1/hr/jobs/{jobId}`; header `Authorization: Bearer <HR_TOKEN>`; body `{"version":0,"title":"Updated Backend Developer","description":"Build resilient backend services.","requirements":"Java, Spring Boot, PostgreSQL","benefits":"Flexible hours","location":"Da Nang","deadline":"2099-12-31"}`. |
| Các bước         | 1. Đăng nhập HR sở hữu job. 2. Gửi PUT. 3. Kiểm response và database.                                                                                                                                                                                                                                         |
| Kết quả mong đợi | HTTP `200`; nội dung thay đổi được lưu, trạng thái vẫn là `DRAFT`, response có version mới.                                                                                                                                                                                                                   |
| Kết quả thực tế  | `JobApiIntegrationTest.updateJob_withOwnerHrToken_shouldUpdateNonClosedJob` xác nhận title, location, status trong response và title/location trong DB. Test chưa assert trực tiếp version trong response; case này kiểm DRAFT, không chứng minh mọi trạng thái chưa đóng.                                    |
| Trạng thái       | Pass phần assertion hiện có — kiểm thử job chọn lọc ngày 12/09/2026; còn thiếu assertion version response.                                                                                                                                                                                                    |

## TC-JOB-005 — HR đi qua vòng đời job hợp lệ

| Trường           | Nội dung                                                                                                                                                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-005                                                                                                                                                                                                                                                              |
| Chức năng / UC   | UC - HR mở, tạm dừng và đóng tin tuyển dụng                                                                                                                                                                                                                             |
| Mục tiêu         | Chứng minh các chuyển trạng thái hợp lệ theo vòng đời nghiệp vụ.                                                                                                                                                                                                        |
| Tiền điều kiện   | HR sở hữu một job `DRAFT`; mỗi request gửi version mới nhất trả về từ request trước.                                                                                                                                                                                    |
| Dữ liệu đầu vào  | Bốn `PATCH /api/v1/hr/jobs/{jobId}/status` với token HR; status lần lượt `OPEN`, `PAUSED`, `OPEN`, `CLOSED`. Mỗi body có `version` hiện tại và `status`, ví dụ `{"version":0,"status":"OPEN"}` ở bước đầu.                                                              |
| Các bước         | 1. Gửi bốn PATCH theo thứ tự. 2. Kiểm mỗi response. 3. Kiểm database.                                                                                                                                                                                                   |
| Kết quả mong đợi | Mỗi request HTTP `200` với jobStatus tương ứng; trạng thái cuối trong DB là `CLOSED`. Việc chỉ công khai job OPEN được kiểm ở TC-JOB-000.                                                                                                                               |
| Kết quả thực tế  | `JobApiIntegrationTest.updateJobStatus_shouldAllowOpenPauseReopenAndCloseLifecycle` xác nhận chuỗi HTTP/status và trạng thái cuối. `JobServiceTest.updateJobStatus_shouldAllowDocumentedLifecycleTransitions` xác nhận chuỗi chuyển và bốn lần saveAndFlush ở mức unit. |
| Trạng thái       | Pass — kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                           |

## TC-JOB-006 — Không được mở lại job đã đóng

| Trường           | Nội dung                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-006                                                                                    |
| Chức năng / UC   | UC - HR quản lý vòng đời job                                                                  |
| Mục tiêu         | Chứng minh `CLOSED` là trạng thái kết thúc.                                                   |
| Tiền điều kiện   | HR sở hữu job đang `CLOSED`; request gửi version hiện tại.                                    |
| Dữ liệu đầu vào  | `PATCH /api/v1/hr/jobs/{jobId}/status` với `status="OPEN"` và version hiện tại.               |
| Các bước         | 1. Đăng nhập HR. 2. Gửi PATCH. 3. Đọc lại job.                                                |
| Kết quả mong đợi | HTTP `400`; `error.message="Job status cannot change from CLOSED to OPEN"`; job vẫn `CLOSED`. |
| Kết quả thực tế  | Đạt qua `JobApiIntegrationTest.updateJobStatus_shouldAllowOpenPauseReopenAndCloseLifecycle`.  |
| Trạng thái       | Pass — kiểm thử job chọn lọc ngày 12/09/2026.                                                 |

## TC-JOB-007 — Chặn cập nhật với version không khớp

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-007                                                                                                                                                                                                                                                                                                                    |
| Chức năng / UC   | UC - HR sửa tin tuyển dụng đồng thời                                                                                                                                                                                                                                                                                          |
| Mục tiêu         | Từ chối cập nhật khi request version khác version của job trong database.                                                                                                                                                                                                                                                     |
| Tiền điều kiện   | HR sở hữu job có version hiện tại khác version trong request.                                                                                                                                                                                                                                                                 |
| Dữ liệu đầu vào  | `PUT /api/v1/hr/jobs/{jobId}`; token HR; body hợp lệ như TC-JOB-004 nhưng `version=1` khi database đang version `0`.                                                                                                                                                                                                          |
| Các bước         | 1. Đăng nhập HR. 2. Gửi PUT với version không khớp. 3. Kiểm response và title trong database.                                                                                                                                                                                                                                 |
| Kết quả mong đợi | HTTP `409`; `error.message="Job has been updated. Reload it before saving changes."`; title trong DB giữ nguyên.                                                                                                                                                                                                              |
| Kết quả thực tế  | `JobApiIntegrationTest.updateJob_withStaleVersion_shouldReturnConflict` gửi version lớn hơn DB một đơn vị và xác nhận 409/title không đổi; đây là kiểm version không khớp. `JobServiceTest.updateJobStatus_withStaleVersion_shouldThrowConflictException` kiểm version cũ thực sự (request 1, DB 2) ở service đổi trạng thái. |
| Trạng thái       | Pass — kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                 |

## TC-JOB-008 — Hai cập nhật đồng thời dùng cùng version

| Trường           | Nội dung                                                                                                                                                                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-008                                                                                                                                                                                                                         |
| Chức năng / UC   | UC HR sửa job đồng thời; optimistic locking                                                                                                                                                                                        |
| Mục tiêu         | Không mất dữ liệu khi hai request cùng gửi version của cùng một Job.                                                                                                                                                               |
| Tiền điều kiện   | HR sở hữu job DRAFT version 0; hai request dùng cùng snapshot version trước khi cập nhật.                                                                                                                                          |
| Dữ liệu đầu vào  | Hai `PUT /api/v1/hr/jobs/{J}` đồng thời, cùng token HR sở hữu và `version=0`, title lần lượt `Concurrent Job One` và `Concurrent Job Two`; các trường khác hợp lệ như TC-JOB-004.                                                  |
| Các bước         | 1. Chuẩn bị hai request. 2. Dùng latch cho hai thread bắt đầu cùng lúc. 3. Chờ response. 4. Kiểm status, version và title trong DB.                                                                                                |
| Kết quả mong đợi | Chính xác một request `200`, request còn lại `409`; version cuối là `1`, title lưu trong DB thuộc một trong hai request.                                                                                                           |
| Kết quả thực tế  | `JobApiIntegrationTest.updateJob_withConcurrentRequestsUsingSameVersion_shouldAllowOnlyOneWrite` xác nhận số response 200/409, version 1 và title thuộc hai giá trị đầu vào. Chưa assert trực tiếp title khớp response 200 cụ thể. |
| Trạng thái       | Pass — kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                                                                                                      |

## TC-JOB-009 — HR chỉ xem danh sách và chi tiết job sở hữu

| Trường           | Nội dung                                                                                                                                                                                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-009                                                                                                                                                                                                                                                     |
| Chức năng / UC   | UC HR quản lý tin tuyển dụng; ownership                                                                                                                                                                                                                        |
| Mục tiêu         | Không trả dữ liệu quản lý job của HR khác.                                                                                                                                                                                                                     |
| Tiền điều kiện   | Fixture danh sách: H có hai job, H2 có một job; fixture chi tiết: job J thuộc H. Mỗi test dùng database sạch.                                                                                                                                                  |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs?page=0&size=10` với token H; `GET /api/v1/hr/jobs/{J}` lần lượt với token H và H2.                                                                                                                                                        |
| Các bước         | 1. H gọi danh sách. 2. Kiểm phân trang và hrId. 3. H đọc chi tiết J. 4. H2 đọc cùng J.                                                                                                                                                                         |
| Kết quả mong đợi | List HTTP `200`, `page=1`, `pageSize=10`, `total=2`, hai row thuộc H; H xem chi tiết nhận `200`, đúng id/hrId/title; H2 nhận `404`, `error.code=RESOURCE_NOT_FOUND`, đúng path.                                                                                |
| Kết quả thực tế  | `JobApiIntegrationTest.getMyJobs_withHrToken_shouldReturnOnlyOwnedJobs`, `JobApiIntegrationTest.getMyJobDetail_withOwnerToken_shouldReturnJob` và `JobApiIntegrationTest.getMyJobDetail_withAnotherHrToken_shouldReturnNotFound` xác nhận các tình huống trên. |
| Trạng thái       | Pass — integration test trong lượt kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                                                                                                      |

## TC-JOB-010 — Candidate không xem được chi tiết job đã đóng

| Trường           | Nội dung                                                                                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-010                                                                                                                                                     |
| Chức năng / UC   | UC tra cứu tin tuyển dụng                                                                                                                                      |
| Mục tiêu         | Không công khai chi tiết job CLOSED qua API candidate.                                                                                                         |
| Tiền điều kiện   | Job J đang CLOSED; candidate active có token hợp lệ.                                                                                                           |
| Dữ liệu đầu vào  | `GET /api/v1/candidate/jobs/{J}` với token candidate.                                                                                                          |
| Các bước         | 1. Tạo fixture job CLOSED. 2. Candidate gọi chi tiết. 3. Kiểm response.                                                                                        |
| Kết quả mong đợi | HTTP `404`; `status=404`, `error.code=RESOURCE_NOT_FOUND`, path đúng endpoint vừa gọi.                                                                         |
| Kết quả thực tế  | `JobApiIntegrationTest.getJobDetail_withClosedJob_shouldReturnNotFound` xác nhận status/code/path. Case này không kiểm riêng khách không token đọc job CLOSED. |
| Trạng thái       | Pass — integration test trong lượt kiểm thử job chọn lọc ngày 12/09/2026.                                                                                      |

## TC-JOB-011 — Chặn sửa nội dung job đã đóng ở mức unit

| Trường           | Nội dung                                                                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-011                                                                                                                                                        |
| Chức năng / UC   | UC HR sửa tin tuyển dụng                                                                                                                                          |
| Mục tiêu         | Service từ chối sửa nội dung job CLOSED.                                                                                                                          |
| Tiền điều kiện   | JobService dùng repository mock; job J thuộc HR, trạng thái CLOSED, version 0.                                                                                    |
| Dữ liệu đầu vào  | Gọi `JobService.updateJob` với version 0 và các giá trị nội dung mới.                                                                                             |
| Các bước         | 1. Mock truy vấn ownership trả job CLOSED. 2. Gọi service. 3. Kiểm exception và message.                                                                          |
| Kết quả mong đợi | Ném `BadRequestException` với message `Closed jobs cannot be edited`.                                                                                             |
| Kết quả thực tế  | `JobServiceTest.updateJob_whenClosedJob_shouldRejectContentChanges` xác nhận exception/message. Đây là unit test, chưa xác minh HTTP response của PUT job CLOSED. |
| Trạng thái       | Pass — unit test trong lượt kiểm thử job chọn lọc ngày 12/09/2026.                                                                                                |
