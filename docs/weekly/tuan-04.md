# Tuần 04

## Đã làm

- Hoàn thành chức năng Authentication cơ bản:
  - Đăng ký tài khoản Candidate.
  - Đăng nhập bằng email và mật khẩu.
  - Mã hóa mật khẩu bằng BCrypt.
  - Sinh JWT Access Token sau khi đăng nhập/đăng ký.
- Hoàn thiện cấu hình Spring Security:
  - Cấu hình hệ thống theo hướng stateless.
  - Thêm JWT Authentication Filter để xác thực request.
  - Phân quyền route theo vai trò Admin, HR và Candidate.
- Xây dựng cấu trúc xử lý lỗi chung cho backend:
  - BadRequestException.
  - ConflictException.
  - ForbiddenActionException.
  - ResourceNotFoundException.
  - GlobalExceptionHandler.
- Triển khai chức năng khởi tạo tài khoản Admin ban đầu thông qua cấu hình môi trường.
- Triển khai chức năng Admin quản lý user:
  - Tạo tài khoản HR hoặc Interviewer.
  - Xem danh sách user có phân trang.
- Triển khai chức năng xem và cập nhật thông tin profile người dùng.
- Đồng bộ entity backend với migration cơ sở dữ liệu ban đầu.

## Đang làm

- Kiểm tra lại luồng phân quyền giữa các vai trò Admin, HR, Candidate và Interviewer.
- Hoàn thiện các API nghiệp vụ cơ bản sau phần xác thực.
- Rà soát lại tên endpoint, DTO và validation để thống nhất toàn hệ thống.

## Kế hoạch tuần tới

- Triển khai chức năng quản lý tin tuyển dụng cho HR.
- Cho phép HR tạo tin tuyển dụng và xem danh sách tin đã đăng.
- Cho phép Candidate xem danh sách công việc đang mở và xem chi tiết công việc.
- Chuẩn bị triển khai các chức năng liên quan đến CV, resume parsing và ứng tuyển.
