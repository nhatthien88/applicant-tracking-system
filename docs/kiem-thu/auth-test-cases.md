# Test case — Authentication và rate limit

Phạm vi: đăng ký, đăng nhập, rate limit và bootstrap tài khoản demo.

## Bằng chứng kiểm thử

Lượt kiểm thử auth lúc **12:28:20 ngày 12/09/2026**,
trên source tại commit **`298a3ba`**.

Lệnh chạy test từ thư mục gốc repository:

```bash
cd src/hire-vn-be
mvn -B '-Dtest=AuthServiceTest,AuthApiIntegrationTest,LoginRateLimitServiceTest,DemoAccountBootstrapInitializerTest,DuplicateConflictConcurrencyIntegrationTest#register_concurrentlyWithSameEmail_shouldReturnOneCreatedOneConflictAndPersistOneUser' test
```

| Suite / phạm vi đã chạy                       | Tests  | Failures | Errors | Skipped |
| --------------------------------------------- | ------ | -------- | ------ | ------- |
| `AuthServiceTest`                             | 6      | 0        | 0      | 0       |
| `AuthApiIntegrationTest`                      | 6      | 0        | 0      | 0       |
| `LoginRateLimitServiceTest`                   | 4      | 0        | 0      | 0       |
| `DemoAccountBootstrapInitializerTest`         | 4      | 0        | 0      | 0       |
| `DuplicateConflictConcurrencyIntegrationTest` | 1      | 0        | 0      | 0       |
| **Tổng**                                      | **21** | **0**    | **0**  | **0**   |

Maven trả `BUILD SUCCESS`, Checkstyle có **0 violations**. Chín TC nghiệp vụ không tương đương 21 test method,
một TC có thể dùng nhiều method làm bằng chứng.

## TC-AUTH-001 — Đăng ký candidate hợp lệ

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-001                                                                                                                                                                                                                                                                                                                                    |
| Chức năng / UC   | UC đăng ký và đăng nhập                                                                                                                                                                                                                                                                                                                        |
| Mục tiêu         | Tạo candidate active kèm profile và token.                                                                                                                                                                                                                                                                                                     |
| Tiền điều kiện   | Email `candidate.register@example.com` chưa tồn tại.                                                                                                                                                                                                                                                                                           |
| Dữ liệu đầu vào  | `POST /api/v1/auth/register`; body `{"fullName":"Candidate Test","email":"candidate.register@example.com","password":"Password123!"}`.                                                                                                                                                                                                         |
| Các bước         | 1. Gửi request. 2. Kiểm response. 3. Kiểm users và user_profiles.                                                                                                                                                                                                                                                                              |
| Kết quả mong đợi | HTTP `201`; `accessToken` không rỗng, `userId` đúng, `role=CANDIDATE`, `tokenType=Bearer`, `expiresIn` tính bằng giây; user active, profile đúng full name, mật khẩu lưu dưới dạng hash.                                                                                                                                                       |
| Kết quả thực tế  | `AuthApiIntegrationTest.register_withValidRequest_shouldCreateCandidateAndProfile` xác nhận response, user/profile và `passwordEncoder.matches`. `AuthServiceTest.register_withNewEmail_shouldCreateActiveCandidateProfileAndReturnToken` xác nhận lưu hash, chuẩn hóa email/tên ở service và chuyển thời gian hết hạn từ mili giây sang giây. |
| Trạng thái       | Pass — kiểm thử auth chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                 |

## TC-AUTH-002 — Chặn email trùng

| Trường           | Nội dung                                                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-002                                                                                                                                                                   |
| Chức năng / UC   | UC đăng ký                                                                                                                                                                    |
| Mục tiêu         | Không tạo trùng user/profile.                                                                                                                                                 |
| Tiền điều kiện   | Email `candidate.duplicate@example.com` đã đăng ký.                                                                                                                           |
| Dữ liệu đầu vào  | `POST /api/v1/auth/register` với cùng email và password hợp lệ.                                                                                                               |
| Các bước         | 1. Gửi request thứ hai. 2. Kiểm response và số record.                                                                                                                        |
| Kết quả mong đợi | HTTP `409`; `status=409`, `error.code=CONFLICT`, `error.message="Email already exists: candidate.duplicate@example.com"`, `path=/api/v1/auth/register`; chỉ một user/profile. |
| Kết quả thực tế  | `AuthApiIntegrationTest.register_withDuplicateEmail_shouldReturnConflict` pass.                                                                                               |
| Trạng thái       | Pass — kiểm thử auth chọn lọc ngày 12/09/2026.                                                                                                                                |

## TC-AUTH-003 — Chặn dữ liệu đăng ký sai

| Trường           | Nội dung                                                                                                                                                                                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-003                                                                                                                                                                                                                                                    |
| Chức năng / UC   | UC đăng ký; SE-04                                                                                                                                                                                                                                              |
| Mục tiêu         | Validate server-side cho tên, email và mật khẩu.                                                                                                                                                                                                               |
| Tiền điều kiện   | Chưa có user nào.                                                                                                                                                                                                                                              |
| Dữ liệu đầu vào  | `POST /api/v1/auth/register`; body `{"fullName":"","email":"invalid-email","password":"short"}`.                                                                                                                                                               |
| Các bước         | 1. Gửi request. 2. Kiểm response và database.                                                                                                                                                                                                                  |
| Kết quả mong đợi | HTTP `400`; `status=400`, `error.code=VALIDATION_FAILED`, `error.message="Validation failed"`, `path=/api/v1/auth/register`; `error.details` có lỗi của `fullName`, `email`, `password`, mỗi mục có `field` và `issue`; không tạo user/profile.                |
| Kết quả thực tế  | `AuthApiIntegrationTest.register_withInvalidRequest_shouldReturnBadRequest` xác nhận status, code, message không rỗng, path và database. Message chính xác và từng mục `error.details` đã đối chiếu với DTO/handler nhưng chưa được test này assert trực tiếp. |
| Trạng thái       | Pass phần assertion hiện có — kiểm thử auth chọn lọc ngày 12/09/2026; còn thiếu assertion message/details.                                                                                                                                                     |

## TC-AUTH-004 — Chặn lần đăng nhập thứ sáu sau năm lần thất bại

| Trường           | Nội dung                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-004                                                                                                                                                                                 |
| Chức năng / UC   | UC đăng nhập; SE-11                                                                                                                                                                         |
| Mục tiêu         | Giới hạn brute-force có ngưỡng kiểm được.                                                                                                                                                   |
| Tiền điều kiện   | Candidate active `candidate.rate-limit@example.com` tồn tại; email chưa có lượt thất bại trong bộ đếm; sáu request nằm trong một phút tính từ lần thất bại đầu tiên.                        |
| Dữ liệu đầu vào  | Sáu lần `POST /api/v1/auth/login` với body `{"email":"candidate.rate-limit@example.com","password":"WrongPassword123!"}`.                                                                   |
| Các bước         | 1. Gửi năm lần đầu. 2. Gửi lần thứ sáu.                                                                                                                                                     |
| Kết quả mong đợi | Năm lần đầu HTTP `401`; lần sáu HTTP `429`, `status=429`, `error.code=RATE_LIMITED`, `error.message="Too many failed login attempts. Try again in one minute."`, `path=/api/v1/auth/login`. |
| Kết quả thực tế  | `AuthApiIntegrationTest.login_afterFiveFailedAttempts_shouldReturnTooManyRequests` pass.                                                                                                    |
| Trạng thái       | Pass — kiểm thử auth chọn lọc ngày 12/09/2026.                                                                                                                                              |

## TC-AUTH-005 — Login trả định danh và role chính thức

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-AUTH-005                                                                                                                                                                                                                                                                                                                                                  |
| Chức năng / UC   | UC đăng nhập, phân quyền giao diện; NC-07                                                                                                                                                                                                                                                                                                                    |
| Mục tiêu         | FE nhận được nguồn contract chính thức để khởi tạo phiên và điều hướng theo role, không tự decode JWT.                                                                                                                                                                                                                                                       |
| Tiền điều kiện   | Candidate active có email và password hợp lệ.                                                                                                                                                                                                                                                                                                                |
| Dữ liệu đầu vào  | `POST /api/v1/auth/login` với thông tin đăng nhập của candidate.                                                                                                                                                                                                                                                                                             |
| Các bước         | 1. Đăng ký candidate demo. 2. Gọi login. 3. So `userId` và `role` trong response với user đã lưu.                                                                                                                                                                                                                                                            |
| Kết quả mong đợi | HTTP `200`; có `accessToken`, `tokenType=Bearer`, `expiresIn`, `userId` đúng và `role=CANDIDATE`; không trả password hash.                                                                                                                                                                                                                                   |
| Kết quả thực tế  | `AuthServiceTest.login_withValidCredentials_shouldAuthenticateAndReturnToken` và `AuthApiIntegrationTest.login_withValidCredentials_shouldReturnAccessToken` pass, kiểm xác thực, token, định danh, role và reset bộ đếm ở service. Việc không trả password/hash phù hợp `AuthResponse` nhưng chưa có assertion trực tiếp về sự vắng mặt của các trường này. |
| Trạng thái       | Pass phần assertion hiện có — kiểm thử auth chọn lọc ngày 12/09/2026; còn thiếu assertion không lộ password/hash.                                                                                                                                                                                                                                            |

## TC-AUTH-006 — Bootstrap tài khoản HR và Candidate demo ở mức unit

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-006                                                                                                                                                                                                                                                                                                                                                                                     |
| Chức năng / UC   | Khởi tạo tài khoản demo cục bộ; NC-07                                                                                                                                                                                                                                                                                                                                                           |
| Mục tiêu         | Kiểm initializer tạo tài khoản mới, bỏ qua tài khoản đã có đúng role và từ chối role xung đột.                                                                                                                                                                                                                                                                                                  |
| Tiền điều kiện   | Repository và password encoder được mock; mỗi tình huống có fixture độc lập, không khởi động backend hoặc sửa database thật.                                                                                                                                                                                                                                                                    |
| Dữ liệu đầu vào  | `DemoAccountBootstrapProperties` với email `hr.demo@example.test`, `candidate.demo@example.test` và password demo hợp lệ; bốn tình huống: disabled, cả hai email chưa có, HR đã có đúng role, email HR thuộc Candidate.                                                                                                                                                                         |
| Các bước         | 1. Thiết lập properties và mock cho từng tình huống. 2. Gọi `DemoAccountBootstrapInitializer.run`. 3. Kiểm số lần lưu, role, active, full name và password encoder. 4. Kiểm exception khi role xung đột.                                                                                                                                                                                        |
| Kết quả mong đợi | Disabled không truy cập persistence; bật và chưa có email thì lưu hai user/profile đúng role; HR đã có đúng role thì bỏ qua HR và chỉ tạo Candidate; email HR thuộc Candidate gây `IllegalStateException` trước khi tạo tài khoản.                                                                                                                                                              |
| Kết quả thực tế  | Bốn method của `DemoAccountBootstrapInitializerTest` pass: `run_whenDisabled_shouldNotAccessPersistence`, `run_whenEnabled_shouldCreateActiveHrAndCandidateProfiles`, `run_whenConfiguredAccountAlreadyExistsWithExpectedRole_shouldSkipIt`, `run_whenConfiguredEmailBelongsToAnotherRole_shouldFailWithoutCreatingAccounts`. Chưa xác minh restart ứng dụng thật hoặc binding biến môi trường. |
| Trạng thái       | Pass — unit test trong lượt kiểm thử auth chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                                             |

## TC-AUTH-007 — Đăng nhập sai mật khẩu

| Trường           | Nội dung                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-007                                                                                                                           |
| Chức năng / UC   | UC đăng nhập                                                                                                                          |
| Mục tiêu         | Từ chối thông tin đăng nhập sai bằng contract lỗi xác thực thống nhất.                                                                |
| Tiền điều kiện   | Candidate active `candidate.invalid-login@example.com` có password `Password123!`; chưa bị rate limit.                                |
| Dữ liệu đầu vào  | `POST /api/v1/auth/login`; body `{"email":"candidate.invalid-login@example.com","password":"WrongPassword123!"}`.                     |
| Các bước         | 1. Đăng ký candidate. 2. Login bằng password sai. 3. Kiểm status và error response.                                                   |
| Kết quả mong đợi | HTTP `401`; `status=401`, `error.code=AUTHENTICATION_FAILED`, `error.message="Invalid email or password"`, `path=/api/v1/auth/login`. |
| Kết quả thực tế  | `AuthApiIntegrationTest.login_withInvalidPassword_shouldReturnUnauthorized` xác nhận các giá trị trên.                                |
| Trạng thái       | Pass — integration test trong lượt kiểm thử auth chọn lọc ngày 12/09/2026.                                                            |

## TC-AUTH-008 — Hai đăng ký đồng thời cùng email

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-008                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Chức năng / UC   | UC đăng ký; xử lý concurrent duplicate                                                                                                                                                                                                                                                                                                                                                                                       |
| Mục tiêu         | Unique constraint bảo vệ dữ liệu khi cả hai request đều vượt qua pre-check email.                                                                                                                                                                                                                                                                                                                                            |
| Tiền điều kiện   | Database test sạch; email `candidate.concurrent@example.com` chưa tồn tại; spy/barrier buộc hai lần `existsByEmail` cùng trả false trước khi ghi.                                                                                                                                                                                                                                                                            |
| Dữ liệu đầu vào  | Hai `POST /api/v1/auth/register` đồng thời với body `{"fullName":"Concurrent Candidate","email":"candidate.concurrent@example.com","password":"Password123!"}`.                                                                                                                                                                                                                                                              |
| Các bước         | 1. Chuẩn bị barrier. 2. Chạy hai request trên hai thread. 3. Chờ cả hai hoàn tất. 4. Kiểm HTTP status và số user/profile.                                                                                                                                                                                                                                                                                                    |
| Kết quả mong đợi | Chính xác một request `201`, một request `409`; chỉ một user và một profile được lưu.                                                                                                                                                                                                                                                                                                                                        |
| Kết quả thực tế  | `DuplicateConflictConcurrencyIntegrationTest.register_concurrentlyWithSameEmail_shouldReturnOneCreatedOneConflictAndPersistOneUser` xác nhận status và số record trên PostgreSQL trong container. `AuthServiceTest.register_whenUsersEmailConstraintLosesRace_shouldThrowExistingConflictException` xác nhận unique violation được chuyển thành conflict. Chỉ method đăng ký của suite concurrency được chạy trong lượt này. |
| Trạng thái       | Pass — integration + unit test trong lượt kiểm thử auth chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                                                            |

## TC-AUTH-009 — Cho phép thử lại khi cửa sổ rate limit hết hạn

| Trường           | Nội dung                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-009                                                                                                                                          |
| Chức năng / UC   | UC đăng nhập; SE-11                                                                                                                                  |
| Mục tiêu         | Kiểm biên hết hạn đúng một phút tính từ lần thất bại đầu tiên.                                                                                       |
| Tiền điều kiện   | `LoginRateLimitService` dùng clock giả; ghi năm lần thất bại của `candidate@example.com` tại `2026-09-01T10:00:00Z`.                                 |
| Dữ liệu đầu vào  | Tăng clock thêm `Duration.ofMinutes(1)` rồi gọi `checkAllowed` cho cùng email.                                                                       |
| Các bước         | 1. Ghi năm lần thất bại. 2. Dịch clock tới đúng thời điểm hết cửa sổ. 3. Gọi `checkAllowed`.                                                         |
| Kết quả mong đợi | Service không ném `TooManyRequestsException`, cho phép xác thực lại; chưa kết luận đăng nhập thành công vì còn phụ thuộc credentials.                |
| Kết quả thực tế  | `LoginRateLimitServiceTest.checkAllowed_afterWindowExpires_shouldAllowLoginAgain` pass với clock giả. Đây không phải test gọi API chờ thật một phút. |
| Trạng thái       | Pass — unit test trong lượt kiểm thử auth chọn lọc ngày 12/09/2026.                                                                                  |
