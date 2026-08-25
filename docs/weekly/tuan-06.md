# Tuần 06

## Đã làm

- Chuẩn hóa các API backend theo prefix `/api/v1`.
- Chuẩn hóa response cho API danh sách với dữ liệu phân trang.
- Chuẩn hóa cách xử lý và trả lỗi từ backend.
- Bổ sung Swagger/OpenAPI để theo dõi và kiểm tra tài liệu API:
  - Swagger UI tại `/swagger`.
  - OpenAPI document tại `/v3/api-docs`.

- Bổ sung Javadoc cho các public method trong Service layer.
- Cấu hình Spotless cho backend và rà soát lại format source code.
- Hoàn thiện bước đầu luồng upload và xử lý CV:
  - Validate file PDF khi upload.
  - Lưu metadata của resume.
  - Trích xuất nội dung văn bản từ PDF bằng Apache PDFBox.
  - Lưu raw text đã trích xuất vào `parsed_resumes`.
  - Cập nhật trạng thái xử lý CV theo `PROCESSING`, `SUCCESS`, `FAILED`.

- Bổ sung `.env.example` để cấu hình các biến môi trường cần thiết cho backend và môi trường phát triển.
- Cập nhật README với hướng dẫn môi trường và cách chạy backend.
- Bổ sung Docker cho môi trường development:
  - PostgreSQL chạy bằng Docker Compose.
  - Backend Spring Boot chạy bằng container.
  - Thiết lập kết nối backend với PostgreSQL thông qua biến môi trường.

## Đang làm

- Frontend ATS hiện vẫn đang trong giai đoạn hoàn thiện từ template Next.js.
- Docker development chưa bao gồm đầy đủ frontend.
- Chưa triển khai bước AI structured extraction từ nội dung CV sang các trường có cấu trúc như:
  - Kỹ năng.
  - Kinh nghiệm.
  - Học vấn.

- Chuẩn bị bổ sung kiểm thử cho luồng upload và parse CV.
- Chuẩn bị triển khai luồng Candidate ứng tuyển vào một tin tuyển dụng.

## Kế hoạch tuần tới

- Hoàn thiện Docker development để PostgreSQL, backend và frontend có thể chạy cùng nhau bằng Docker Compose.
- Bổ sung unit test cho các nghiệp vụ backend đã triển khai.
- Bổ sung test case thủ công cho các chức năng chính.
- Thiết lập GitHub Actions CI để tự động kiểm tra format, build và test backend.
- Xây dựng giao diện ATS bước đầu trên frontend.
- Tiếp tục hoàn thiện luồng ứng tuyển và các chức năng liên quan đến CV.
- Chuẩn bị bước trích xuất dữ liệu có cấu trúc từ `raw_text` của CV.
