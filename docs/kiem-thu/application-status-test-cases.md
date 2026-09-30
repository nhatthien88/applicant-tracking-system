# Test case — Quyết định trạng thái application

Phạm vi: Quyền HR/Admin, điều kiện CV đã review, trạng thái kết thúc, history/audit và quyết định đồng thời.

## Bằng chứng kiểm thử

Lượt kiểm thử lúc **13:00:56 ngày 12/09/2026**,
trên source tại commit **`298a3ba`**.

Lệnh đã chạy từ thư mục gốc repository, dùng chung cho bốn tài liệu application, application-status, resume và matching:

```bash
cd src/hire-vn-be
mvn -B '-Dtest=Application*Test,Resume*Test,SkillListNormalizerTest,Matching*Test,MatchScoreCalculatorTest,ExperienceDurationCalculatorTest,DuplicateConflictConcurrencyIntegrationTest,CorsIntegrationTest' test
```

| Suite / phạm vi đã chạy               | Tests  | Failures | Errors | Skipped |
| ------------------------------------- | ------ | -------- | ------ | ------- |
| `ApplicationStatusApiIntegrationTest` | 11     | 0        | 0      | 0       |
| `ApplicationStatusServiceTest`        | 10     | 0        | 0      | 0       |
| **Tổng**                              | **21** | **0**    | **0**  | **0**   |

Maven trả `BUILD SUCCESS`,
Checkstyle có **0 violations**.
8 TC nghiệp vụ không tương đương 21 test method.

## TC-APP-007 — HR sở hữu job đổi trạng thái khi CV đã review

| Trường           | Nội dung                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-007                                                                                                       |
| Chức năng / UC   | UC HR ra quyết định; BR-03, BR-08                                                                                |
| Mục tiêu         | Lưu quyết định do con người tạo, history và audit.                                                               |
| Tiền điều kiện   | H sở hữu J; A thuộc J; parsed resume của A là `REVIEWED`; A đang `PENDING`.                                      |
| Dữ liệu đầu vào  | `PATCH /api/v1/hr/jobs/{J}/applications/{A}/status`; token H; body `{"status":"ACCEPTED"}`.                      |
| Các bước         | 1. H gửi request. 2. Kiểm A, status history và audit log.                                                        |
| Kết quả mong đợi | HTTP `200`; A là `ACCEPTED`; có một history `PENDING→ACCEPTED`; audit `APPLICATION_STATUS_CHANGED`.              |
| Kết quả thực tế  | `ApplicationStatusApiIntegrationTest.updateStatus_withOwnerHrAndReviewedResume_shouldWriteHistoryAndAudit` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                        |

## TC-APP-008 — Chặn quyết định khi CV chưa review

| Trường           | Nội dung                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-008                                                                                                            |
| Chức năng / UC   | UC HR ra quyết định; BR-03                                                                                            |
| Mục tiêu         | Không cho máy/chưa review dẫn tới quyết định.                                                                         |
| Tiền điều kiện   | H sở hữu J/A; parsed resume `PENDING_REVIEW`; A `PENDING`.                                                            |
| Dữ liệu đầu vào  | `PATCH /api/v1/hr/jobs/{J}/applications/{A}/status`; token H; body `{"status":"ACCEPTED"}`.                           |
| Các bước         | 1. H gửi request. 2. Kiểm A, history, audit.                                                                          |
| Kết quả mong đợi | HTTP `400`; status vẫn `PENDING`; không có history/audit mới.                                                         |
| Kết quả thực tế  | `ApplicationStatusApiIntegrationTest.updateStatus_withPendingReviewResume_shouldReturnBadRequestWithoutHistory` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                             |

## TC-APP-009 — Chặn HR khác và candidate đổi trạng thái

| Trường           | Nội dung                                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-APP-009                                                                                                                                                                                                                                       |
| Chức năng / UC   | UC HR ra quyết định; SE-05, SE-06, BR-08                                                                                                                                                                                                         |
| Mục tiêu         | Áp dụng cả role authorization và ownership.                                                                                                                                                                                                      |
| Tiền điều kiện   | H sở hữu J/A; H2 và candidate C không có quyền đổi A.                                                                                                                                                                                            |
| Dữ liệu đầu vào  | `PATCH /api/v1/hr/jobs/{J}/applications/{A}/status`, body `{"status":"ACCEPTED"}`; lần lượt token H2 và C.                                                                                                                                       |
| Các bước         | 1. H2 gửi request. 2. C gửi request. 3. Kiểm A/history/audit.                                                                                                                                                                                    |
| Kết quả mong đợi | H2 nhận `404`; C nhận `403`; application không đổi.                                                                                                                                                                                              |
| Kết quả thực tế  | `ApplicationStatusApiIntegrationTest.updateStatus_withAnotherHr_shouldReturnNotFound` và `ApplicationStatusApiIntegrationTest.updateStatus_withCandidateToken_shouldReturnForbidden` pass; kiểm HTTP và history, test HR khác kiểm cả status DB. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                        |

## TC-APP-010 — Admin đổi application bất kỳ đã review

| Trường           | Nội dung                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-010                                                                                          |
| Chức năng / UC   | UC Admin quản lý application; BR-08                                                                 |
| Mục tiêu         | Admin được phép quyết định cross-job nhưng vẫn có history.                                          |
| Tiền điều kiện   | Admin có token hợp lệ; application X đang `PENDING`, CV `REVIEWED`.                                 |
| Dữ liệu đầu vào  | `PATCH /api/v1/admin/applications/{X}/status`; token Admin; body `{"status":"REJECTED"}`.           |
| Các bước         | 1. Admin gửi request. 2. Kiểm status và history actor.                                              |
| Kết quả mong đợi | HTTP `200`; status mới được lưu; history có actor là Admin.                                         |
| Kết quả thực tế  | `ApplicationStatusApiIntegrationTest.updateStatus_withAdmin_shouldChangeAnyApplicationStatus` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                           |

## TC-APP-011 — Gửi lại trạng thái hiện tại là idempotent

| Trường           | Nội dung                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-011                                                                                                |
| Chức năng / UC   | UC HR ra quyết định; BR-08                                                                                |
| Mục tiêu         | Không tạo history/audit trùng nếu status không thay đổi.                                                  |
| Tiền điều kiện   | H sở hữu J/A; A đang `ACCEPTED`; parsed resume `REVIEWED`.                                                |
| Dữ liệu đầu vào  | Gọi service đổi A sang `ACCEPTED` với actor H.                                                            |
| Các bước         | 1. Gọi service với status hiện tại. 2. Kiểm số history/audit write.                                       |
| Kết quả mong đợi | Trả response `ACCEPTED`; không lưu history hoặc audit mới.                                                |
| Kết quả thực tế  | `ApplicationStatusServiceTest.updateStatusForHr_withUnchangedStatus_shouldNotWriteDuplicateHistory` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                 |

## TC-APP-012 — Phân quyền xem status history

| Trường           | Nội dung                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-012                                                                                                                                                  |
| Chức năng / UC   | HR/Admin xem lịch sử quyết định; SE-05, SE-06, BR-08                                                                                                        |
| Mục tiêu         | Chỉ HR sở hữu job hoặc Admin được đọc history; candidate và HR khác không được truy cập.                                                                    |
| Tiền điều kiện   | H sở hữu J/A; có H2, candidate và Admin; A đã có một history quyết định.                                                                                    |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/applications/{A}/status-history` với token HR khác/candidate; `GET /api/v1/admin/applications/{A}/status-history` với token Admin. |
| Các bước         | 1. Chuẩn bị history. 2. Gọi endpoint HR bằng H2 và candidate. 3. Gọi endpoint Admin. 4. Kiểm status và trang history.                                       |
| Kết quả mong đợi | HR khác nhận `404`, candidate nhận `403`; Admin nhận trang history `200`, total `1`.                                                                        |
| Kết quả thực tế  | `ApplicationStatusApiIntegrationTest.getStatusHistory_shouldEnforceRoleAndJobOwnership` pass.                                                               |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                   |

## TC-APP-013 — ACCEPTED và REJECTED là trạng thái kết thúc

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-APP-013                                                                                                                                                                                                                                                                                                               |
| Chức năng / UC   | UC HR/Admin ra quyết định; BR-08                                                                                                                                                                                                                                                                                         |
| Mục tiêu         | Không cho HR hoặc Admin chuyển một application đã `ACCEPTED`/`REJECTED` sang trạng thái khác.                                                                                                                                                                                                                            |
| Tiền điều kiện   | CV của application là `REVIEWED`; application đã được chuyển từ `PENDING` sang `ACCEPTED` hoặc `REJECTED`.                                                                                                                                                                                                               |
| Dữ liệu đầu vào  | HR gọi `ACCEPTED→REJECTED`; Admin gọi `REJECTED→ACCEPTED` (các chuyển tiếp sang `PENDING` cũng phải bị chặn).                                                                                                                                                                                                            |
| Các bước         | 1. Chuyển application PENDING thành terminal. 2. Lưu status, reviewedBy, reviewedAt và số history/audit. 3. Thử đổi sang trạng thái khác. 4. So lại DB; chạy unit cho bốn chuyển tiếp terminal.                                                                                                                          |
| Kết quả mong đợi | HTTP `400`; status, `reviewedBy`, `reviewedAt` trong DB không đổi; không tạo history/audit mới.                                                                                                                                                                                                                          |
| Kết quả thực tế  | `ApplicationStatusApiIntegrationTest.updateStatus_withOwnerHr_shouldNotLeaveAcceptedTerminalState` và `ApplicationStatusApiIntegrationTest.updateStatus_withAdmin_shouldNotLeaveRejectedTerminalState` kiểm HTTP/DB. `ApplicationStatusServiceTest` kiểm thêm bốn chuyển tiếp từ ACCEPTED/REJECTED sang trạng thái khác. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                |

## TC-APP-014 — Quyết định đồng thời chỉ giữ một transition thực

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-APP-014                                                                                                                                                                                                                                                                                                                                                           |
| Chức năng / UC   | UC HR ra quyết định; BR-08; optimistic locking                                                                                                                                                                                                                                                                                                                       |
| Mục tiêu         | Nhiều transaction cùng đọc `PENDING` chỉ được commit một quyết định và không tạo history/audit dựa trên snapshot cũ.                                                                                                                                                                                                                                                 |
| Tiền điều kiện   | Application có CV `REVIEWED`, đang `PENDING`, `version = 0`.                                                                                                                                                                                                                                                                                                         |
| Dữ liệu đầu vào  | Ba transaction cùng load application trước khi flush; hai request HR gần đồng thời gửi `ACCEPTED` và `REJECTED`.                                                                                                                                                                                                                                                     |
| Các bước         | 1. Ở test repository, cho ba transaction cùng đọc version 0 rồi cùng ghi. 2. Với fixture mới, gửi đồng thời hai quyết định qua API. 3. Kiểm status, version, history và audit của từng kịch bản.                                                                                                                                                                     |
| Kết quả mong đợi | Test repository: một write thành công, hai stale write bị optimistic-lock conflict, version cuối `1`. Test API: một HTTP `200`, request còn lại `400` hoặc `409` tùy thứ tự xử lý; version `1`, đúng một history `PENDING→status cuối` và một audit `APPLICATION_STATUS_CHANGED`.                                                                                    |
| Kết quả thực tế  | `ApplicationStatusApiIntegrationTest.concurrentTransactions_withSameApplicationVersion_shouldAllowOneWriteAndRejectTwoStaleWrites` kiểm stale write ở repository; `ApplicationStatusApiIntegrationTest.concurrentStatusDecisions_shouldWriteOneRealHistoryAndAuditTransition` kiểm race qua API và history/audit. Test repository không thực hiện ghi history/audit. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                                            |
