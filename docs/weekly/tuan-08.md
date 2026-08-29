# Tuần 08

## Đã làm

- Hoàn thiện backend cho luồng Candidate ứng tuyển vào tin tuyển dụng:
  - Candidate chọn resume thuộc sở hữu của mình để ứng tuyển.
  - Chỉ cho phép ứng tuyển khi job đang ở trạng thái `OPEN`.
  - Kiểm tra tài khoản Candidate đang hoạt động.
  - Ngăn Candidate ứng tuyển trùng vào cùng một job.

- Bổ sung API cho HR quản lý application theo job:
  - Xem danh sách application theo job có phân trang và sắp xếp.
  - Xem chi tiết application.
  - Kiểm tra HR chỉ được xem application của job thuộc quyền sở hữu.

- Bổ sung DTO request/response cho Application:
  - Thông tin Candidate.
  - Thông tin Resume và trạng thái parse.
  - Dữ liệu Parsed Resume phục vụ HR xem xét hồ sơ.

- Bổ sung migration V2 cho phần Resume AI:
  - Soft delete cho resume.
  - Bảng `resume_parse_jobs` để theo dõi job parse AI, trạng thái, lượt thử và token sử dụng.
  - Lưu metadata kết quả trích xuất AI trong `parsed_resumes`.
  - Bảng `audit_logs` append-only phục vụ truy vết thao tác nhạy cảm.
  - Đã chạy migration V2 thành công trên môi trường local.

- Cập nhật cấu hình Gemini trong `.env.example` và `application.yaml`.

## Đang làm

- Tích hợp `resume_parse_jobs` vào luồng xử lý resume để AI parsing chạy bất đồng bộ.
- Bổ sung AuditLogService để ghi audit log cho các thao tác nhạy cảm.
- Bổ sung unit test cho các nghiệp vụ ApplicationService.
- Bổ sung test case thủ công cho luồng ứng tuyển và HR xem application.
- Hoàn thiện mapping kết quả Gemini sang dữ liệu `ParsedResume`.

## Kế hoạch tuần tới

- Hoàn thiện worker xử lý job AI và cơ chế retry khi gọi Gemini thất bại.
- Hoàn thiện audit log cho thao tác duyệt/từ chối application và các thao tác nhạy cảm khác.
- Viết unit test cho ApplicationService và AI adapter bằng mock.
- Viết test case cho:
  - Candidate ứng tuyển thành công.
  - Candidate ứng tuyển trùng.
  - Candidate dùng resume không thuộc sở hữu.
  - HR xem application không thuộc job của mình.
- Kiểm thử đầy đủ luồng upload CV, parse AI và HR xem dữ liệu trích xuất.
- Cập nhật báo cáo Chương 4 và Chương 5 theo phần cài đặt và kết quả kiểm thử.
