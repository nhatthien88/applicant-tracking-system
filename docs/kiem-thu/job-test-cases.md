# Test cases - Job

## Phạm vi

Chức năng công khai xem job `OPEN` qua `GET /api/v1/candidate/jobs` và
`GET /api/v1/candidate/jobs/{jobId}`, cùng các nghiệp vụ HR tạo, sửa và thay đổi vòng đời
tin tuyển dụng qua API `/api/v1/hr/jobs`.
Vòng đời hợp lệ là `DRAFT → OPEN ↔ PAUSED → CLOSED`; `CLOSED` là trạng thái kết thúc.
Kỹ thuật: phân vùng tương đương, kiểm thử chuyển trạng thái và optimistic locking. Bằng chứng Pass:
Round 1, 2026-09-05.

## TC-JOB-000 - Khách xem được job đang mở, nhưng không truy cập nghiệp vụ Candidate

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-JOB-000 |
| Chức năng / UC | UC - Khách tra cứu tin tuyển dụng |
| Mục tiêu | Cho phép người chưa đăng nhập xem job `OPEN`, nhưng không làm lộ upload CV hoặc nộp đơn. |
| Tiền điều kiện | Có một job `OPEN` trong hệ thống. Không gửi header `Authorization`. |
| Dữ liệu đầu vào | `GET /api/v1/candidate/jobs`, `GET /api/v1/candidate/jobs/{openJobId}`, `GET /api/v1/candidate/resumes`, `POST /api/v1/candidate/jobs/{openJobId}/applications`. |
| Các bước | 1. Gọi hai API đọc job. 2. Gọi API CV và API nộp đơn không token. |
| Kết quả mong đợi | Hai API đọc trả `200`; API CV và nộp đơn trả `401 UNAUTHENTICATED`. |
| Kết quả thực tế | Đạt qua `JobApiIntegrationTest.getAllOpenJobs_withoutAuthentication_shouldReturnOnlyOpenJobs`, `getJobDetail_withOpenJobWithoutAuthentication_shouldReturnJob` và `candidateOwnedEndpoints_withoutAuthentication_shouldRemainUnauthorized`. |
| Trạng thái | Pass — Round 2, 2026-09-07. |

## TC-JOB-001 - HR tạo tin tuyển dụng thành công

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-001                                                                                                                                                                                                                                                                                                                                  |
| Chức năng / UC   | UC - HR tạo tin tuyển dụng                                                                                                                                                                                                                                                                                                                  |
| Mục tiêu         | Chứng minh HR đang hoạt động tạo được tin tuyển dụng mới.                                                                                                                                                                                                                                                                                   |
| Tiền điều kiện   | Đã đăng nhập bằng tài khoản role HR đang hoạt động; có access token hợp lệ.                                                                                                                                                                                                                                                                 |
| Dữ liệu đầu vào  | Method: `POST`; URL: `/api/v1/hr/jobs`; Header: `Authorization: Bearer <HR_TOKEN>`, `Content-Type: application/json`; Body: `{"title":"Backend Developer","description":"Build ATS backend services","requirements":"Java, Spring Boot, PostgreSQL","benefits":"Competitive salary","location":"Ho Chi Minh City","deadline":"2026-09-30"}` |
| Các bước         | 1. Gửi request tạo tin tuyển dụng với dữ liệu đầu vào. 2. Đọc HTTP status code. 3. Kiểm tra body response. 4. Kiểm tra bản ghi mới trong bảng `jobs`.                                                                                                                                                                                       |
| Kết quả mong đợi | HTTP `201`; response có `title="Backend Developer"`, `location="Ho Chi Minh City"`, `jobStatus="DRAFT"`; bảng `jobs` có bản ghi mới gắn với HR đang đăng nhập.                                                                                                                                                                              |
| Kết quả thực tế  | Đạt qua `JobApiIntegrationTest.createJob_withActiveHrToken_shouldCreateDraftJob`.                                                                                                                                                                                                                                                          |
| Trạng thái       | Pass — Round 1, 2026-09-05.                                                                                                                                                                                                                                                                                         |

## TC-JOB-002 - Chặn tạo tin khi thiếu tiêu đề

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-002                                                                                                                                                                                                                                                                                                                 |
| Chức năng / UC   | UC - HR tạo tin tuyển dụng                                                                                                                                                                                                                                                                                                 |
| Mục tiêu         | Chứng minh hệ thống validate dữ liệu bắt buộc phía server.                                                                                                                                                                                                                                                                 |
| Tiền điều kiện   | Đã đăng nhập bằng tài khoản role HR đang hoạt động; có access token hợp lệ.                                                                                                                                                                                                                                                |
| Dữ liệu đầu vào  | Method: `POST`; URL: `/api/v1/hr/jobs`; Header: `Authorization: Bearer <HR_TOKEN>`, `Content-Type: application/json`; Body: `{"title":"","description":"Build ATS backend services","requirements":"Java, Spring Boot, PostgreSQL","benefits":"Competitive salary","location":"Ho Chi Minh City","deadline":"2026-09-30"}` |
| Các bước         | 1. Gửi request tạo tin tuyển dụng với `title` rỗng. 2. Đọc HTTP status code. 3. Kiểm tra body lỗi. 4. Kiểm tra không có bản ghi mới trong bảng `jobs`.                                                                                                                                                                     |
| Kết quả mong đợi | HTTP `400`; response có `status=400`, `error="Bad Request"`, `message="title: Title is required"`, `path="/api/v1/hr/jobs"`; bảng `jobs` không tạo bản ghi mới.                                                                                                                                                            |
| Kết quả thực tế  | Đạt qua `JobApiIntegrationTest.createJob_withInvalidRequest_shouldReturnBadRequest`.                                                                                                                                                               |
| Trạng thái       | Pass — Round 1, 2026-09-05.                                                                                                                                                                                                                  |

## TC-JOB-003 - Candidate không được tạo tin tuyển dụng

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-JOB-003                                                                                                                                                                                                                                                                                                                                         |
| Chức năng / UC   | UC - HR tạo tin tuyển dụng                                                                                                                                                                                                                                                                                                                         |
| Mục tiêu         | Chứng minh role Candidate không có quyền gọi API tạo tin tuyển dụng.                                                                                                                                                                                                                                                                               |
| Tiền điều kiện   | Đã đăng nhập bằng tài khoản role Candidate; có access token hợp lệ.                                                                                                                                                                                                                                                                                |
| Dữ liệu đầu vào  | Method: `POST`; URL: `/api/v1/hr/jobs`; Header: `Authorization: Bearer <CANDIDATE_TOKEN>`, `Content-Type: application/json`; Body: `{"title":"Backend Developer","description":"Build ATS backend services","requirements":"Java, Spring Boot, PostgreSQL","benefits":"Competitive salary","location":"Ho Chi Minh City","deadline":"2026-09-30"}` |
| Các bước         | 1. Gửi request tạo tin tuyển dụng bằng token Candidate. 2. Đọc HTTP status code. 3. Kiểm tra body lỗi. 4. Kiểm tra không có bản ghi mới trong bảng `jobs`.                                                                                                                                                                                         |
| Kết quả mong đợi | HTTP `403`; bảng `jobs` không tạo bản ghi mới.                                                                                                                                                                                                                                                                                                     |
| Kết quả thực tế  | Đạt qua `JobApiIntegrationTest.createJob_withCandidateToken_shouldReturnForbidden`.                                                                                                                                                                                                                                                            |
| Trạng thái       | Pass — Round 1, 2026-09-05.                                                                                                                                                                                                                  |

## TC-JOB-004 - HR sửa nội dung của job chưa đóng

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-JOB-004 |
| Chức năng / UC | UC - HR quản lý tin tuyển dụng |
| Mục tiêu | Chứng minh HR chỉ sửa nội dung job mình sở hữu khi job chưa đóng. |
| Tiền điều kiện | HR sở hữu một job `DRAFT` và dùng `version` hiện tại trong response. |
| Dữ liệu đầu vào | `PUT /api/v1/hr/jobs/{jobId}`; header `Authorization: Bearer <HR_TOKEN>`; body `{"version":0,"title":"Updated Backend Developer","description":"Build resilient backend services.","requirements":"Java, Spring Boot, PostgreSQL","benefits":"Flexible hours","location":"Da Nang","deadline":"2099-12-31"}`. |
| Các bước | 1. Đăng nhập HR sở hữu job. 2. Gửi PUT. 3. Kiểm response và database. |
| Kết quả mong đợi | HTTP `200`; nội dung thay đổi được lưu, trạng thái vẫn là `DRAFT`, response có version mới. |
| Kết quả thực tế | Đạt qua `JobApiIntegrationTest.updateJob_withOwnerHrToken_shouldUpdateNonClosedJob`. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-JOB-005 - HR đi qua vòng đời job hợp lệ

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-JOB-005 |
| Chức năng / UC | UC - HR mở, tạm dừng và đóng tin tuyển dụng |
| Mục tiêu | Chứng minh các chuyển trạng thái hợp lệ theo vòng đời nghiệp vụ. |
| Tiền điều kiện | HR sở hữu một job `DRAFT`; mỗi request gửi version mới nhất trả về từ request trước. |
| Dữ liệu đầu vào | Bốn PATCH có token HR và body lần lượt `{"version":0,"status":"OPEN"}`, `{"version":1,"status":"PAUSED"}`, `{"version":2,"status":"OPEN"}`, `{"version":3,"status":"CLOSED"}`. |
| Các bước | 1. Gửi bốn PATCH theo thứ tự. 2. Kiểm mỗi response. 3. Kiểm database. |
| Kết quả mong đợi | Mỗi request HTTP `200`; trạng thái cuối `CLOSED`. Candidate chỉ thấy job lúc `OPEN`. |
| Kết quả thực tế | Đạt qua `JobApiIntegrationTest.updateJobStatus_shouldAllowOpenPauseReopenAndCloseLifecycle` và `getAllOpenJobs_shouldReturnOnlyOpenJobs`. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-JOB-006 - Không được mở lại job đã đóng

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-JOB-006 |
| Chức năng / UC | UC - HR quản lý vòng đời job |
| Mục tiêu | Chứng minh `CLOSED` là trạng thái kết thúc. |
| Tiền điều kiện | HR sở hữu job đang `CLOSED`. |
| Dữ liệu đầu vào | `PATCH /api/v1/hr/jobs/{jobId}/status` với `status="OPEN"` và version hiện tại. |
| Các bước | 1. Đăng nhập HR. 2. Gửi PATCH. 3. Đọc lại job. |
| Kết quả mong đợi | HTTP `400`; job vẫn `CLOSED`. |
| Kết quả thực tế | Đạt qua `JobApiIntegrationTest.updateJobStatus_shouldAllowOpenPauseReopenAndCloseLifecycle`. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-JOB-007 - Chặn cập nhật với version cũ

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-JOB-007 |
| Chức năng / UC | UC - HR sửa tin tuyển dụng đồng thời |
| Mục tiêu | Ngăn client cũ ghi đè thay đổi mới hơn. |
| Tiền điều kiện | HR sở hữu job có version hiện tại khác version trong request. |
| Dữ liệu đầu vào | `PUT /api/v1/hr/jobs/{jobId}`; token HR; body hợp lệ như TC-JOB-004 nhưng `version=1` khi database đang version `0`. |
| Các bước | 1. Đăng nhập HR. 2. Gửi PUT version cũ. 3. Kiểm response và title trong database. |
| Kết quả mong đợi | HTTP `409`; nội dung trong database không đổi và client phải tải lại job. |
| Kết quả thực tế | Đạt qua `JobApiIntegrationTest.updateJob_withStaleVersion_shouldReturnConflict`. |
| Trạng thái | Pass — Round 1, 2026-09-05. |

## TC-JOB-008 - Hai cập nhật đồng thời dùng cùng version

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-JOB-008 |
| Chức năng / UC | UC HR sửa job đồng thời; optimistic locking |
| Mục tiêu | Không mất dữ liệu khi hai request cùng gửi version của cùng một Job. |
| Dữ liệu đầu vào | Hai `PUT /api/v1/hr/jobs/{J}` đồng thời, cùng `version=0`, nhưng title khác nhau. |
| Kết quả mong đợi | Chính xác một request `200`, request còn lại `409`; version cuối là `1` và title là của request thành công. |
| Kết quả thực tế | `JobApiIntegrationTest.updateJob_withConcurrentRequestsUsingSameVersion_shouldAllowOnlyOneWrite` pass. |
| Trạng thái | Pass — Round 2, 2026-09-06. |
