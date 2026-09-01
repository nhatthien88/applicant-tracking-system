# Tuần 07

## Đã làm

- Bổ sung unit test backend cho `JobService`.
- Kiểm thử các nghiệp vụ chính của chức năng tạo tin tuyển dụng ở Service layer, bao gồm trường hợp hợp lệ và các trường hợp không thỏa điều kiện nghiệp vụ.
- Tạo tài liệu test case cho chức năng HR tạo tin tuyển dụng tại:
  - `docs/kiem-thu/job-test-cases.md`.

- Xây dựng các test case ban đầu:
  - `TC-JOB-001`: HR tạo tin tuyển dụng thành công.
  - `TC-JOB-002`: từ chối tạo tin khi thiếu tiêu đề.
  - `TC-JOB-003`: Candidate không được phép tạo tin tuyển dụng.

- Thiết lập GitHub Actions workflow cho backend:
  - Chạy khi push lên `main`, các nhánh `tuan-*` và khi mở Pull Request.
  - Kiểm tra format bằng Spotless.
  - Build và chạy test bằng Maven.

- Bổ sung Spring Boot Actuator và endpoint health check cho backend.
- Hoàn thiện thêm môi trường Docker development:
  - Bổ sung health check cho backend.
  - Thêm container frontend.
  - Cấu hình frontend chờ backend hoạt động trước khi khởi động.
  - Bổ sung `NEXT_PUBLIC_API_URL` để frontend lấy địa chỉ backend từ biến môi trường.

- Bổ sung Dockerfile development cho frontend Next.js.
- Cập nhật giao diện frontend bước đầu cho hệ thống ATS.
- Tổ chức frontend theo các thư mục `app`, `components` và `services` để tiếp tục phát triển các màn hình và kết nối API.

## Đang làm

- Tiếp tục bổ sung unit test và test case theo quy định kiểm thử của đồ án.
- Các test case thủ công cho chức năng Job mới được xây dựng, chưa hoàn tất lượt chạy kiểm thử thực tế.
- Tiếp tục xây dựng giao diện frontend song song với hoàn thiện các chức năng backend.
- Hoàn thiện các luồng nghiệp vụ ATS chính trên frontend.
- Chuẩn bị kiểm thử cho chức năng upload CV và trích xuất nội dung bằng PDFBox.

## Kế hoạch tuần tới

- Mở rộng test case cho các chức năng:
  - Đăng nhập và phân quyền.
  - Upload CV.
  - Ứng tuyển vào tin tuyển dụng.

- Bổ sung kiểm thử cho luồng upload CV và trích xuất raw text bằng Apache PDFBox.
- Tiếp tục hoàn thiện frontend theo các luồng nghiệp vụ chính của ATS.
- Kết nối frontend với các API backend đã xây dựng.
- Tiếp tục hoàn thiện các trạng thái loading, dữ liệu rỗng và lỗi trên giao diện.
- Bổ sung ma trận truy vết giữa yêu cầu và test case khi các bộ test case chính được hoàn thiện.
- Cập nhật nội dung Chương 4 và Chương 5 của báo cáo dựa trên phần cài đặt, CI và kết quả kiểm thử thực tế.
