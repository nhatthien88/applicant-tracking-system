# Test case — Authentication và rate limit

Kỹ thuật: phân vùng tương đương và giá trị biên. Bằng chứng Pass: Round 1, 2026-09-05.
## TC-AUTH-001 — Đăng ký candidate hợp lệ

| Trường           | Nội dung                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-AUTH-001                                                                                                                            |
| Chức năng / UC   | UC đăng ký và đăng nhập                                                                                                                |
| Mục tiêu         | Tạo candidate active kèm profile và token.                                                                                             |
| Tiền điều kiện   | Email `candidate.register@example.com` chưa tồn tại.                                                                                   |
| Dữ liệu đầu vào  | `POST /api/v1/auth/register`; body `{"fullName":"Candidate Test","email":"candidate.register@example.com","password":"Password123!"}`. |
| Các bước         | 1. Gửi request. 2. Kiểm response. 3. Kiểm users và user_profiles.                                                                      |
| Kết quả mong đợi | HTTP `201`; `accessToken` không rỗng; user role `CANDIDATE`, active; profile có đúng full name.                                        |
| Kết quả thực tế  | `AuthApiIntegrationTest.register_withValidRequest_shouldCreateCandidateAndProfile` pass.                                               |
| Trạng thái       | Pass — Round 1, 2026-09-05,                                                                                                  |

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
