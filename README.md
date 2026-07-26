# Hệ thống quản lý tuyển dụng và trích xuất thông tin CV (ATS with Resume Parsing)

## Giới thiệu đề tài

Hệ thống quản lý tuyển dụng (ATS) tích hợp AI nhằm tự động hóa quy trình tuyển dụng. Hệ thống hỗ trợ tự động trích xuất thông tin từ CV (PDF/DOCX) thành dữ liệu có cấu trúc và chấm điểm độ khớp với mô tả công việc (JD) để xếp hạng ứng viên, giúp HR ra quyết định nhanh và khách quan hơn.

## Công nghệ sử dụng

- **Frontend:** Next.js (React + TypeScript)
- **Backend:** Spring Boot, JPA/Hibernate
- **Cơ sở dữ liệu:** PostgreSQL
- **Xử lý tài liệu & AI:** Apache PDFBox (đọc văn bản), Claude API (trích xuất thực thể), pgvector (lưu trữ và truy vấn vector, semantic search)
- **Triển khai:** Docker, Docker Compose

## Cấu trúc thư mục

- `docs/BaoCao/`: Chứa các bản báo cáo theo tuần (PDF/Word).
- `docs/phan-tich/`: Tài liệu SRS, Use Case, Business Rules.
- `docs/thiet-ke/`: ERD, Database Schema, Architecture.
- `docs/weekly/`: Nhật ký tiến độ làm việc hàng tuần.
- `src/backend/`: Mã nguồn Spring Boot backend.
- `src/frontend/`: Mã nguồn Next.js frontend.
- `database/`: Các file SQL và Flyway migration.

## Hướng dẫn cài đặt và chạy (Sẽ cập nhật):
