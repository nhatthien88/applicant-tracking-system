# Test case — Đối sánh CV–JD và ranking

Phạm vi: cấu hình, phân quyền, queue tính lại điểm, ranking, chuẩn hóa kỹ năng và kinh nghiệm. Dùng dữ liệu demo và embedding mock trong test.

## Bằng chứng kiểm thử

Lượt kiểm thử lúc **13:00:56 ngày 12/09/2026**,
trên source tại commit **`298a3ba`**.

Lệnh đã chạy từ thư mục gốc repository, dùng chung cho bốn tài liệu application, application-status, resume và matching:

```bash
cd src/hire-vn-be
mvn -B '-Dtest=Application*Test,Resume*Test,SkillListNormalizerTest,Matching*Test,MatchScoreCalculatorTest,ExperienceDurationCalculatorTest,DuplicateConflictConcurrencyIntegrationTest,CorsIntegrationTest' test
```

| Suite / phạm vi đã chạy                 | Tests  | Failures | Errors | Skipped |
| --------------------------------------- | ------ | -------- | ------ | ------- |
| `MatchingApiIntegrationTest`            | 5      | 0        | 0      | 0       |
| `MatchingDataRepositoryIntegrationTest` | 1      | 0        | 0      | 0       |
| `ExperienceDurationCalculatorTest`      | 9      | 0        | 0      | 0       |
| `MatchingRecalculationJobServiceTest`   | 2      | 0        | 0      | 0       |
| `MatchingServiceTest`                   | 4      | 0        | 0      | 0       |
| `MatchScoreCalculatorTest`              | 8      | 0        | 0      | 0       |
| **Tổng**                                | **29** | **0**    | **0**  | **0**   |

Maven trả `BUILD SUCCESS`,
Checkstyle có **0 violations**.
11 TC nghiệp vụ không tương đương 29 test method.

## TC-MATCH-001 — HR sở hữu job xem và sửa config hợp lệ

| Trường           | Nội dung                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-001                                                                                                                                                                                   |
| Chức năng / UC   | UC cấu hình matching; BR-06                                                                                                                                                                    |
| Mục tiêu         | Đọc default và cập nhật trọng số có optimistic version.                                                                                                                                        |
| Tiền điều kiện   | H sở hữu J; config của J version `0`.                                                                                                                                                          |
| Dữ liệu đầu vào  | `GET` rồi `PATCH /api/v1/hr/jobs/{J}/matches/config`, token H; body `{"version":0,"skillsWeight":45,"experienceWeight":40,"educationWeight":15,"strongThreshold":75,"potentialThreshold":55}`. |
| Các bước         | 1. GET config. 2. PATCH config. 3. Kiểm response.                                                                                                                                              |
| Kết quả mong đợi | GET trả `200`, version `0`, skillsWeight `50`, strongThreshold `70`; PATCH trả `200`, version `1`, experienceWeight `40`.                                                                      |
| Kết quả thực tế  | `MatchingApiIntegrationTest.matchingEndpoints_withOwnerHr_shouldManageConfigAndReturnAnEmptyResultPage` pass.                                                                                  |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                      |

## TC-MATCH-002 — Chặn tổng trọng số khác 100

| Trường           | Nội dung                                                                                                                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-002                                                                                                                                                                                                                              |
| Chức năng / UC   | UC cấu hình matching; BR-06                                                                                                                                                                                                               |
| Mục tiêu         | Không ghi cấu hình sai tổng trọng số.                                                                                                                                                                                                     |
| Tiền điều kiện   | H sở hữu J, config hiện hữu.                                                                                                                                                                                                              |
| Dữ liệu đầu vào  | `PATCH /api/v1/hr/jobs/{J}/matches/config`, token H; body `{"version":0,"skillsWeight":50,"experienceWeight":12,"educationWeight":10,"strongThreshold":70,"potentialThreshold":50}` (tổng 90).                                            |
| Các bước         | 1. Gửi PATCH. 2. Kiểm HTTP và error message. 3. Ở unit service riêng, kiểm không ghi config khi tổng trọng số sai.                                                                                                                        |
| Kết quả mong đợi | HTTP `400`, message `Matching weights must total exactly 100`; unit service từ chối trước khi ghi config.                                                                                                                                 |
| Kết quả thực tế  | `MatchingApiIntegrationTest.matchingConfig_withInvalidWeightTotal_shouldReturnBadRequest` và `MatchingServiceTest.updateConfig_withWeightsNotTotalingOneHundred_shouldRejectBeforeWriting` pass. API test không đọc lại DB sau PATCH lỗi. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                 |

## TC-MATCH-003 — Chỉ matching CV đã review

| Trường           | Nội dung                                                                                                                                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-003                                                                                                                                                                                                                 |
| Chức năng / UC   | UC recalculate matching; BR-03                                                                                                                                                                                               |
| Mục tiêu         | Không gọi embedding hoặc tạo kết quả cho CV `PENDING_REVIEW`.                                                                                                                                                                |
| Tiền điều kiện   | Unit service: H sở hữu J; repository mock không trả CV REVIEWED đủ điều kiện.                                                                                                                                                |
| Dữ liệu đầu vào  | Gọi `MatchingService.recalculateMatches(hrId, jobId)` với fixture không có resume đã review.                                                                                                                                 |
| Các bước         | 1. Gọi service với fixture rỗng. 2. Kiểm recalculatedCount. 3. Verify không gọi embedding client và gửi danh sách rỗng cho result writer.                                                                                    |
| Kết quả mong đợi | `recalculatedCount=0`; embedding provider không được gọi; result writer nhận danh sách rỗng.                                                                                                                                 |
| Kết quả thực tế  | `MatchingServiceTest.recalculateMatches_withoutReviewedResume_shouldNotCallEmbeddingProvider` pass ở mức unit. Response này thuộc service; endpoint POST recalculate trả `202` và thông tin queue job, không trả ngay count. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                    |

## TC-MATCH-004 — Lưu điểm, giải thích và rank cho CV đã review

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-004                                                                                                                                                                                                                                                                                                      |
| Chức năng / UC   | UC matching và ranking; BR-05                                                                                                                                                                                                                                                                                     |
| Mục tiêu         | Kết quả có điểm thành phần, explanation và thứ hạng; không chứa CV thô, email hoặc số điện thoại.                                                                                                                                                                                                                 |
| Tiền điều kiện   | H sở hữu J; A có parsed resume `REVIEWED`; dữ liệu CV/JD demo; embedding client mock.                                                                                                                                                                                                                             |
| Dữ liệu đầu vào  | Unit service với CV REVIEWED và embedding mock; integration repository ghi vector/result demo rồi đọc ranked page.                                                                                                                                                                                                |
| Các bước         | 1. Gọi service tính điểm trong unit test. 2. Kiểm lệnh gửi cho result writer. 3. Trong integration test riêng, lưu embedding/result vào PostgreSQL pgvector. 4. Đọc ranked page.                                                                                                                                  |
| Kết quả mong đợi | Service tính một hồ sơ đủ điều kiện và gọi result writer; repository lưu/đọc embedding và result có score, explanation, rank. Contract PII của HTTP ranking được kiểm ở TC-MATCH-007.                                                                                                                             |
| Kết quả thực tế  | `MatchingServiceTest.recalculateMatches_shouldUseOnlyReviewedResumesAndKeepApplicationStatusUntouched` và `MatchingDataRepositoryIntegrationTest.matchingStorage_shouldPersistPgvectorEmbeddingsAndRankedResult` pass ở hai tầng độc lập. Chưa chứng minh luồng HTTP queue → worker → kết quả ranking hoàn chỉnh. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                         |

## TC-MATCH-005 — Chặn HR không sở hữu job

| Trường           | Nội dung                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-005                                                                                                                                |
| Chức năng / UC   | UC matching; SE-06                                                                                                                          |
| Mục tiêu         | Không lộ config/result job khác.                                                                                                            |
| Tiền điều kiện   | H sở hữu J; H2 không sở hữu J.                                                                                                              |
| Dữ liệu đầu vào  | Token H2 gọi `GET /api/v1/hr/jobs/{J}/matches/config`, `GET /api/v1/hr/jobs/{J}/matches` và `POST /api/v1/hr/jobs/{J}/matches/recalculate`. |
| Các bước         | 1. H2 gọi từng endpoint. 2. Kiểm response.                                                                                                  |
| Kết quả mong đợi | Mỗi endpoint trả HTTP `404`; không ghi audit `MATCH_RESULTS_VIEWED` cho H2.                                                                 |
| Kết quả thực tế  | `MatchingApiIntegrationTest.matchingEndpoints_withNonOwnerHr_shouldNotExposeJobData` pass, kiểm cả ranking và audit.                        |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                   |

## TC-MATCH-006 — Queue matching background job

| Trường           | Nội dung                                                                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-006                                                                                                                        |
| Chức năng / UC   | UC recalculate matching; AP-08                                                                                                      |
| Mục tiêu         | Không chờ Gemini embedding trong HTTP request.                                                                                      |
| Tiền điều kiện   | H sở hữu J; dùng cấu hình integration test để kiểm việc tạo/đọc queue job, không chờ worker hoàn tất.                               |
| Dữ liệu đầu vào  | `POST /api/v1/hr/jobs/{J}/matches/recalculate` với token HR sở hữu J.                                                               |
| Các bước         | 1. Gọi endpoint recalculate. 2. Kiểm response. 3. Đọc trạng thái job bằng ID nhận được.                                             |
| Kết quả mong đợi | POST trả HTTP `202`, có ID, jobId và `QUEUED`; `GET /api/v1/hr/jobs/{J}/matches/recalculate/{id}` trả `200`, ID và jobId tương ứng. |
| Kết quả thực tế  | `MatchingApiIntegrationTest.matchingEndpoints_withOwnerHr_shouldManageConfigAndReturnAnEmptyResultPage` pass.                       |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                           |

## TC-MATCH-007 — Ranking hiển thị tên ứng viên cho HR sở hữu job

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mã TC            | TC-MATCH-007                                                                                                                                                                                                                                                                                                                               |
| Chức năng / UC   | UC matching và xếp hạng; BR-07                                                                                                                                                                                                                                                                                                             |
| Mục tiêu         | HR sở hữu job xem được tên ứng viên cùng điểm và có audit truy cập ranking.                                                                                                                                                                                                                                                                |
| Tiền điều kiện   | H sở hữu J; candidate C có profile `fullName=Demo Candidate`, resume, application và match result demo của J.                                                                                                                                                                                                                              |
| Dữ liệu đầu vào  | `GET /api/v1/hr/jobs/{J}/matches?page=0&size=10` với token H.                                                                                                                                                                                                                                                                              |
| Các bước         | 1. H gọi ranking. 2. Kiểm row của C. 3. Kiểm audit. 4. H2 không sở hữu J gọi cùng endpoint.                                                                                                                                                                                                                                                |
| Kết quả mong đợi | H nhận `candidateId`, `applicationId`, `candidateFullName=Demo Candidate` và score; không có CV thô/email/số điện thoại; tạo một `MATCH_RESULTS_VIEWED`. H2 nhận `404` và không tạo audit event.                                                                                                                                           |
| Kết quả thực tế  | `MatchingApiIntegrationTest.matchingResults_withOwnerHr_shouldIncludeCandidateFullNameAndRecordAudit` kiểm tên, thiếu email/phone/raw text và audit; `MatchingApiIntegrationTest.matchingEndpoints_withNonOwnerHr_shouldNotExposeJobData` kiểm chặn HR khác. API test chưa assert score hoặc việc tên không được dùng làm input tính điểm. |
| Trạng thái       | Pass phần assertion hiện có — kiểm thử chọn lọc ngày 12/09/2026; score và input tính điểm cần assertion riêng.                                                                                                                                                                                                                             |

## TC-MATCH-008 — Kỹ năng gộp vẫn được tính theo từng kỹ năng

| Trường           | Nội dung                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-008                                                                                             |
| Chức năng / UC   | UC matching và ranking; BR-03, BR-05                                                                     |
| Mục tiêu         | Bảo đảm dữ liệu CV cũ có chuỗi kỹ năng gộp không làm điểm kỹ năng bằng 0 sai lệch.                       |
| Tiền điều kiện   | JD demo yêu cầu `SQL` và `Python`; parsed resume `REVIEWED` có JSON skills cũ `"SQL, Excel, Python"`.    |
| Dữ liệu đầu vào  | Unit calculator: JD yêu cầu SQL/Python, CV skills `["SQL, Excel, Python"]`, semantic similarity fixture. |
| Các bước         | Tính `MatchScoreCalculator` với semantic similarity demo.                                                |
| Kết quả mong đợi | `matchedSkills=["python","sql"]`, `missingSkills` rỗng, skillsScore `100`; đây là kiểm thử calculator.   |
| Kết quả thực tế  | `MatchScoreCalculatorTest.calculate_withLegacyGroupedSkills_shouldMatchEachAtomicRequiredSkill` pass.    |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                |

## TC-MATCH-009 — Nhận diện kỹ năng theo ranh giới từ và ký hiệu

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-009                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Chức năng / UC   | UC matching và ranking; BR-05                                                                                                                                                                                                                                                                                                                                                                                                   |
| Mục tiêu         | Không cộng nhầm Java từ JavaScript hoặc bỏ sót kỹ năng có dấu.                                                                                                                                                                                                                                                                                                                                                                  |
| Tiền điều kiện   | Unit MatchScoreCalculator dùng JD/CV fixture và semantic score cố định.                                                                                                                                                                                                                                                                                                                                                         |
| Dữ liệu đầu vào  | Các fixture Java/JavaScript, SQL/PostgreSQL/MySQL, Spring/Spring Boot, C#/.NET/Node.js; trường hợp không nhận diện skill.                                                                                                                                                                                                                                                                                                       |
| Các bước         | 1. Tính score từng fixture. 2. Kiểm required/matched/missing skills. 3. Kiểm semantic fallback.                                                                                                                                                                                                                                                                                                                                 |
| Kết quả mong đợi | Kỹ năng khớp đúng term; ưu tiên cụm cụ thể khi chồng lấn; nhận kỹ năng ở các vị trí độc lập và có dấu; không nhận diện skill thì dùng semantic score.                                                                                                                                                                                                                                                                           |
| Kết quả thực tế  | `MatchScoreCalculatorTest.calculate_shouldMatchSkillsOnlyAtTermBoundaries`, `MatchScoreCalculatorTest.calculate_shouldMatchDistinctSkillsInSeparateOccurrences`, `MatchScoreCalculatorTest.calculate_shouldPreferTheMostSpecificOverlappingSkill`, `MatchScoreCalculatorTest.calculate_shouldRecognizeSkillsWithPunctuation` và `MatchScoreCalculatorTest.calculate_withoutRecognizedSkill_shouldFallbackToSemanticScore` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                                                                                                       |

## TC-MATCH-010 — Tính kinh nghiệm từ khoảng thời gian có cấu trúc

| Trường           | Nội dung                                                                                                                                                                                                                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-010                                                                                                                                                                                                                                                                                                                                         |
| Chức năng / UC   | UC matching và ranking; BR-05                                                                                                                                                                                                                                                                                                                        |
| Mục tiêu         | Không đếm trùng thời gian làm việc hoặc cộng cả khoảng nghỉ.                                                                                                                                                                                                                                                                                         |
| Tiền điều kiện   | Unit calculator dùng Clock cố định `2026-04-15`; dữ liệu dạng extracted field và reviewed string.                                                                                                                                                                                                                                                    |
| Dữ liệu đầu vào  | Fixture YYYY, YYYY-MM, ngày đầy đủ; hai công việc liền nhau/chồng nhau/cách nhau; công việc hiện tại; ngày lỗi hoặc không có khoảng hợp lệ.                                                                                                                                                                                                          |
| Các bước         | 1. Gọi calculateYears cho từng fixture. 2. Kiểm số năm. 3. Kiểm ngày lỗi không gây exception và không có interval hợp lệ trả null.                                                                                                                                                                                                                   |
| Kết quả mong đợi | Khoảng 10 năm trả 10; chồng lấn 2020–2023 và 2022–2024 trả 4 năm; hai khoảng 2015–2017 và 2022–2025 trả 5 năm; công việc hiện tại dùng Clock; bỏ qua ngày lỗi.                                                                                                                                                                                       |
| Kết quả thực tế  | Toàn bộ 9 test của `ExperienceDurationCalculatorTest` pass, bao gồm `ExperienceDurationCalculatorTest.calculateYears_withOverlappingJobs_shouldNotDoubleCount`, `ExperienceDurationCalculatorTest.calculateYears_withGappedJobs_shouldNotCountTheGap` và `ExperienceDurationCalculatorTest.calculateYears_withCurrentJob_shouldUseTheInjectedClock`. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                                                                                                                                            |

## TC-MATCH-011 — Tính điểm kinh nghiệm và học vấn thành phần

| Trường           | Nội dung                                                                                                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mã TC            | TC-MATCH-011                                                                                                                                                                                                                            |
| Chức năng / UC   | UC matching và ranking; BR-05                                                                                                                                                                                                           |
| Mục tiêu         | Dùng số năm từ dữ liệu cấu trúc và yêu cầu riêng của JD.                                                                                                                                                                                |
| Tiền điều kiện   | Unit calculator có CV/JD demo và trọng số matching.                                                                                                                                                                                     |
| Dữ liệu đầu vào  | CV có 10 năm từ structured dates, JD yêu cầu 3 năm; fixture khác có yêu cầu kinh nghiệm/học vấn tường minh.                                                                                                                             |
| Các bước         | 1. Tính MatchScoreCalculator. 2. Kiểm experienceScore, educationScore và explanation của fixture.                                                                                                                                       |
| Kết quả mong đợi | CV 10 năm đáp ứng yêu cầu 3 năm nhận experienceScore `100`; điểm thành phần được tính theo yêu cầu riêng, không phụ thuộc số năm suy đoán từ mô tả tự do.                                                                               |
| Kết quả thực tế  | `MatchScoreCalculatorTest.calculate_withTenYearsFromStructuredDates_shouldUseExperienceScoreWithoutTextFallback` và `MatchScoreCalculatorTest.calculate_withExplicitExperienceAndEducationRequirements_shouldScoreSeparateFields` pass. |
| Trạng thái       | Pass — kiểm thử chọn lọc ngày 12/09/2026.                                                                                                                                                                                               |
