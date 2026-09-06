# Tuần 09

## Đã làm

- Hoàn thiện P1 cho backend Job:
  - Job mới được tạo ở trạng thái `DRAFT`.
  - HR quản lý vòng đời `DRAFT → OPEN ↔ PAUSED → CLOSED`; `CLOSED` là trạng thái kết thúc.
  - HR cập nhật nội dung job và trạng thái qua API riêng.
  - Áp dụng optimistic locking bằng trường `version`; request dùng version cũ nhận HTTP `409`.
  - Bổ sung Flyway V5 cho lifecycle và V6 cho optimistic locking.

- Hoàn thiện luồng Candidate theo dõi application:
  - Candidate xem danh sách application của chính mình.
  - Candidate chỉ xem được chi tiết application thuộc sở hữu của mình.
  - API trả phân trang theo convention `PageResponse`.

- Bổ sung audit truy cập PII cho HR:
  - Ghi `JOB_APPLICATIONS_VIEWED` khi HR xem danh sách application của job sở hữu.
  - Ghi `APPLICATION_VIEWED` khi HR xem chi tiết application.
  - Metadata audit chỉ lưu ID, phạm vi truy cập và số lượng bản ghi; không sao chép PII ứng viên.

- Bổ sung và cập nhật test:
  - Unit test cho `JobService` và `ApplicationService`.
  - Integration test cho lifecycle job, optimistic locking, candidate ownership và audit log.
  - Lượt kiểm thử Round 1 ngày 2026-09-05: `mvn spotless:check test` đạt 142 tests, 0 failures, 0 errors.

- Chuẩn hoá tài liệu kiểm thử:
  - Bổ sung test case theo mã `TC-*` cho Auth, Resume, Application, Job và Matching.
  - Bổ sung API smoke test và ma trận truy vết 27 yêu cầu QT/NC/BR theo TC-08.
  - Ghi rõ các yêu cầu chưa có test case hoặc chưa được kiểm.

## Kế hoạch tuần tới

- Chạy lại đầy đủ formatter, unit test và integration test với Docker/Testcontainers; cập nhật evidence theo kết quả thực tế.
- Hoàn thiện các test còn thiếu cho status history, PII audit và source trace của parsed resume.
- Hoàn thành FE
- Hoàn thành BE
- Hoàn thành Báo Cáo
