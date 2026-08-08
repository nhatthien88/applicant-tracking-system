# Tuần 05

## Đã làm

- Triển khai chức năng quản lý tin tuyển dụng cho HR:
  - HR tạo tin tuyển dụng mới.
  - HR xem danh sách tin tuyển dụng do mình đăng.
  - HR xem chi tiết tin tuyển dụng của mình.
- Triển khai chức năng xem tin tuyển dụng cho Candidate:
  - Candidate xem danh sách công việc đang mở.
  - Candidate xem chi tiết một công việc.
- Xây dựng các DTO phục vụ chức năng tin tuyển dụng:
  - CreateJobRequest.
  - JobResponse.
- Hoàn thiện service xử lý nghiệp vụ tin tuyển dụng:
- Rà soát lại luồng Admin, User Profile và Job để bảo đảm các API nền tảng hoạt động thống nhất với phân quyền.

## Đang làm

- Hoàn thiện validation cho dữ liệu tạo tin tuyển dụng.
- Rà soát lại cách đặt tên endpoint để thống nhất giữa HR và Candidate.
- Chuẩn bị triển khai chức năng Candidate ứng tuyển vào công việc.
- Chuẩn bị thiết kế luồng upload CV và lưu thông tin resume.

## Kế hoạch tuần tới

- Triển khai chức năng Candidate nộp hồ sơ ứng tuyển vào một công việc.
- Xây dựng API quản lý Application:
  - Candidate xem các đơn ứng tuyển của mình.
  - HR xem danh sách ứng viên theo từng tin tuyển dụng.
  - HR cập nhật trạng thái đơn ứng tuyển.
- Bắt đầu triển khai chức năng upload CV.
- Chuẩn bị bước trích xuất nội dung CV để phục vụ resume parsing.
- Nghiên cứu tích hợp AI để trích xuất thông tin CV và đối sánh CV với JD.
