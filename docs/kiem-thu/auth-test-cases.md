# Test case — Authentication và rate limit

Kỹ thuật: phân vùng tương đương và giá trị biên. Bằng chứng Pass được ghi theo từng case. Các
assertion contract bổ sung ngày 07/09/2026 chỉ được đánh dấu Pass sau quality gate tương ứng.
## TC-AUTH-001 — Đăng ký candidate hợp lệ

| Trường           | Nội dung                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-001                                                                                                                            |
| Chức năng / UC   | UC đăng ký và đăng nhập                                                                                                                |
| Mục tiêu         | Tạo candidate active kèm profile và token.                                                                                             |
| Tiền điều kiện   | Email `candidate.register@example.com` chưa tồn tại.                                                                                   |
| Dữ liệu đầu vào  | `POST /api/v1/auth/register`; body `{"fullName":"Candidate Test","email":"candidate.register@example.com","password":"Password123!"}`. |
| Các bước         | 1. Gửi request. 2. Kiểm response. 3. Kiểm users và user_profiles.                                                                      |
| Kết quả mong đợi | HTTP `201`; `accessToken` không rỗng; `userId` là số của user vừa tạo; `role` là `CANDIDATE`; user active và profile có đúng full name. |
| Kết quả thực tế  | `AuthServiceTest.register_withNewEmail_shouldCreateActiveCandidateProfileAndReturnToken` và `AuthApiIntegrationTest.register_withValidRequest_shouldCreateCandidateAndProfile` pass. |
| Trạng thái       | Pass — Quality gate 2026-09-12. |

## TC-AUTH-002 — Chặn email trùng

| Trường           | Nội dung                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-AUTH-002                                                                                            |
| Chức năng / UC   | UC đăng ký                                                                                             |
| Mục tiêu         | Không tạo trùng user/profile.                                                                          |
| Tiền điều kiện   | Email `candidate.duplicate@example.com` đã đăng ký.                                                    |
| Dữ liệu đầu vào  | `POST /api/v1/auth/register` với cùng email và password hợp lệ.                                        |
| Các bước         | 1. Gửi request thứ hai. 2. Kiểm response và số record.                                                 |
| Kết quả mong đợi | HTTP `409`; message `Email already exists: candidate.duplicate@example.com`; chỉ còn một user/profile. |
| Kết quả thực tế  | `AuthApiIntegrationTest.register_withDuplicateEmail_shouldReturnConflict` pass.                        |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                  |

## TC-AUTH-003 — Chặn dữ liệu đăng ký sai

| Trường           | Nội dung                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-AUTH-003                                                                                      |
| Chức năng / UC   | UC đăng ký; SE-04                                                                                |
| Mục tiêu         | Validate server-side cho tên, email và mật khẩu.                                                 |
| Tiền điều kiện   | Chưa có user nào.                                                                                |
| Dữ liệu đầu vào  | `POST /api/v1/auth/register`; body `{"fullName":"","email":"invalid-email","password":"short"}`. |
| Các bước         | 1. Gửi request. 2. Kiểm response và database.                                                    |
| Kết quả mong đợi | HTTP `400`; `status=400`, `error="Bad Request"`; không tạo user/profile.                         |
| Kết quả thực tế  | `AuthApiIntegrationTest.register_withInvalidRequest_shouldReturnBadRequest` pass.                |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                            |

## TC-AUTH-004 — Khoá tạm sau sáu lần login sai

| Trường           | Nội dung                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-004                                                                                                               |
| Chức năng / UC   | UC đăng nhập; SE-11                                                                                                       |
| Mục tiêu         | Giới hạn brute-force có ngưỡng kiểm được.                                                                                 |
| Tiền điều kiện   | Candidate `candidate.rate-limit@example.com` tồn tại.                                                                     |
| Dữ liệu đầu vào  | Sáu lần `POST /api/v1/auth/login` với body `{"email":"candidate.rate-limit@example.com","password":"WrongPassword123!"}`. |
| Các bước         | 1. Gửi năm lần đầu. 2. Gửi lần thứ sáu.                                                                                   |
| Kết quả mong đợi | Năm lần đầu HTTP `401`; lần sáu HTTP `429`, message `Too many failed login attempts. Try again in one minute.`            |
| Kết quả thực tế  | `AuthApiIntegrationTest.login_afterFiveFailedAttempts_shouldReturnTooManyRequests` pass.                                  |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                                     |

## TC-AUTH-005 — Login trả định danh và role chính thức

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-AUTH-005 |
| Chức năng / UC | UC đăng nhập, phân quyền giao diện; NC-10 |
| Mục tiêu | FE nhận được nguồn contract chính thức để khởi tạo phiên và điều hướng theo role, không tự decode JWT. |
| Tiền điều kiện | Candidate active có email và password hợp lệ. |
| Dữ liệu đầu vào | `POST /api/v1/auth/login` với thông tin đăng nhập của candidate. |
| Các bước | 1. Đăng ký candidate demo. 2. Gọi login. 3. So `userId` và `role` trong response với user đã lưu. |
| Kết quả mong đợi | HTTP `200`; có `accessToken`, `tokenType=Bearer`, `expiresIn`, `userId` đúng và `role=CANDIDATE`; không trả password hash. |
| Kết quả thực tế | `AuthServiceTest.login_withValidCredentials_shouldAuthenticateAndReturnToken` và `AuthApiIntegrationTest.login_withValidCredentials_shouldReturnAccessToken` pass. |
| Trạng thái | Pass — Quality gate 2026-09-12. |

## TC-AUTH-006 — Bootstrap tài khoản HR và Candidate demo

| Trường | Nội dung |
| --- | --- |
| Mã TC | TC-AUTH-006 |
| Chức năng / UC | Khởi tạo tài khoản demo cục bộ; NC-10 |
| Mục tiêu | Tạo idempotent một HR và một Candidate active từ biến môi trường, không tạo dữ liệu nghiệp vụ. |
| Tiền điều kiện | `DEMO_ACCOUNTS_BOOTSTRAP_ENABLED=true`; hai email khác nhau và chưa tồn tại. |
| Dữ liệu đầu vào | Hai bộ `DEMO_HR_*` và `DEMO_CANDIDATE_*` hợp lệ trong `.env` cục bộ. |
| Các bước | 1. Khởi động backend. 2. Kiểm `users` và `user_profiles`. 3. Khởi động lại backend. 4. Đổi role của một email cấu hình rồi khởi động lại. |
| Kết quả mong đợi | Lần đầu có đúng một HR và một Candidate active cùng profile; lần sau không tạo trùng hoặc ghi đè; role xung đột làm backend dừng khởi động; không seed CV, job hay application. |
| Kết quả thực tế | `DemoAccountBootstrapInitializerTest` kiểm tra disabled, tạo hai account, idempotent và xung đột role. |
| Trạng thái | Pass — 2026-09-12; unit test và Spotless cho ba tệp bootstrap mới pass. |
