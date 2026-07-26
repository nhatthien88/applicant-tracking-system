# Chương 1: Mở đầu

## 1.1. Lý do chọn đề tài

Trong quy trình tuyển dụng hiện nay, bộ phận nhân sự (HR) thường phải xử lý hàng trăm hồ sơ ứng viên (CV) cho mỗi vị trí tuyển dụng, mỗi CV có định dạng và bố cục trình bày khác nhau (PDF, DOCX, nhiều kiểu layout). Việc đọc, nhập liệu và sàng lọc thủ công tốn nhiều thời gian, dễ bỏ sót ứng viên phù hợp và không đảm bảo tính nhất quán khi đánh giá. Các hệ thống ATS chuyên nghiệp trên thị trường như Greenhouse, Lever đã giải quyết vấn đề này bằng cách số hóa toàn bộ quy trình, tuy nhiên chi phí sử dụng cao và khó tùy biến cho các doanh nghiệp vừa và nhỏ tại Việt Nam.

Xuất phát từ thực tế đó, đề tài hướng đến xây dựng một hệ thống ATS có khả năng tự động trích xuất thông tin có cấu trúc từ CV (kỹ năng, kinh nghiệm, học vấn) và chấm điểm mức độ phù hợp giữa CV và mô tả công việc (JD) bằng tìm kiếm ngữ nghĩa (semantic search), giúp rút ngắn thời gian sàng lọc và hỗ trợ HR ra quyết định chính xác hơn.

## 1.2. Mục tiêu đề tài

Đề tài hướng tới các mục tiêu cụ thể sau:

1. Xây dựng hệ thống quản lý tuyển dụng số hóa: tin tuyển dụng, hồ sơ ứng viên, quy trình phỏng vấn và đánh giá.
2. Xây dựng pipeline trích xuất thông tin CV tự động (PDF) sử dụng Apache PDFBox để đọc nội dung và Claude API để bóc tách, chuẩn hóa các trường dữ liệu (kỹ năng, kinh nghiệm, học vấn) thành hồ sơ có cấu trúc, đạt độ chính xác trích xuất ở mức chấp nhận được để phục vụ xếp hạng.
3. Xây dựng cơ chế khớp CV–JD bằng vector embedding lưu trữ và truy vấn qua pgvector trên PostgreSQL, trả về danh sách ứng viên được xếp hạng theo độ phù hợp kèm giải thích điểm số.
4. Xây dựng giao diện quản trị (Next.js) cho phép HR/Interviewer/Admin thao tác trên toàn bộ quy trình tuyển dụng.
5. Triển khai hệ thống chạy thực tế (đóng gói Docker).

## 1.3. Đối tượng sử dụng

- **Nhà tuyển dụng / HR**: đăng tin tuyển dụng, quản lý ứng viên, xem điểm khớp và ra quyết định.
- **Người phỏng vấn (Interviewer)**: xem hồ sơ ứng viên, ghi nhận đánh giá sau phỏng vấn.
- **Quản trị viên (Admin)**: quản lý người dùng, phân quyền, cấu hình hệ thống.
- **Người ứng tuyển**: xem danh sách công việc, tải lên CV, nộp CV ứng tuyển, nhận kết quả ứng tuyển.

## 1.4. Phạm vi đề tài

**Trong phạm vi (MVP — bắt buộc):**

- Quản lý tin tuyển dụng & ứng viên
- Tải lên và trích xuất CV cơ bản (định dạng PDF)
- Khớp JD & xếp hạng ứng viên bằng semantic search
- Đăng nhập & phân quyền theo vai trò

**Mở rộng (nếu còn thời gian):**

- Giải thích điểm khớp chi tiết
- Quy trình phỏng vấn & đánh giá đầy đủ
- Báo cáo, thống kê tuyển dụng
- Hỗ trợ thêm định dạng CV (DOCX)

## 1.5. Phương pháp thực hiện & công nghệ dự kiến

- **Backend**: Spring Boot, Spring Data JPA/Hibernate — xây dựng REST API cho các nghiệp vụ tuyển dụng.
- **Cơ sở dữ liệu**: PostgreSQL kết hợp extension pgvector để lưu trữ và truy vấn vector embedding phục vụ tìm kiếm ngữ nghĩa.
- **Trích xuất CV**: Apache PDFBox để đọc văn bản thô từ file PDF, kết hợp Claude API để phân tích ngôn ngữ tự nhiên và chuẩn hóa thông tin thành dữ liệu có cấu trúc (JSON).
- **Frontend**: Next.js (React + TypeScript) xây dựng giao diện quản trị.
- **Phương pháp phát triển**: xây dựng theo từng module tăng dần (incremental), ưu tiên hoàn thiện pipeline lõi (trích xuất → chuẩn hóa → embedding → matching) trước, sau đó mở rộng các chức năng quản lý xung quanh.
- **Kiểm thử**: unit test cho các thành phần xử lý dữ liệu quan trọng (parser, matching service); kiểm thử thủ công luồng nghiệp vụ chính.
- **Triển khai**: đóng gói bằng Docker để chạy thử nghiệm thực tế.

## 1.6. Bố cục báo cáo

Báo cáo được trình bày theo cấu trúc chuẩn đồ án ngành CNTT, gồm 6 chương:

- **Chương 1 — Mở đầu**: lý do chọn đề tài, mục tiêu, phạm vi, đối tượng, phương pháp.
- **Chương 2 — Khảo sát hiện trạng & cơ sở lý thuyết**: khảo sát các hệ thống ATS hiện có, cơ sở lý thuyết về trích xuất thông tin tài liệu và tìm kiếm ngữ nghĩa.
- **Chương 3 — Phân tích & thiết kế hệ thống**: yêu cầu chức năng/phi chức năng, sơ đồ use case, mô hình dữ liệu (ERD), kiến trúc hệ thống.
- **Chương 4 — Cài đặt & triển khai**: môi trường công nghệ, xây dựng các chức năng chính, pipeline trích xuất CV và chấm điểm khớp JD.
- **Chương 5 — Kiểm thử & đánh giá**: kịch bản kiểm thử, kết quả, đánh giá.
- **Chương 6 — Kết luận & hướng phát triển**.
