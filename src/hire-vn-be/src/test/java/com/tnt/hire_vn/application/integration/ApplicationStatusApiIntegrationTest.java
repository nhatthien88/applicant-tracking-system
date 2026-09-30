package com.tnt.hire_vn.application.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.application.repository.ApplicationStatusHistoryRepository;
import com.tnt.hire_vn.common.audit.enums.AuditAction;
import com.tnt.hire_vn.common.audit.repository.AuditLogRepository;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

class ApplicationStatusApiIntegrationTest extends AbstractPostgresIntegrationTest {
    private static final String PASSWORD = "Password123!";
    private static final LocalDate FUTURE_DEADLINE = LocalDate.of(2099, 12, 31);
    private static final String HR_STATUS_PATH =
            "/api/v1/hr/jobs/{jobId}/applications/{applicationId}/status";
    private static final String HR_HISTORY_PATH =
            "/api/v1/hr/jobs/{jobId}/applications/{applicationId}/status-history";
    private static final String ADMIN_STATUS_PATH =
            "/api/v1/admin/applications/{applicationId}/status";
    private static final String ADMIN_HISTORY_PATH =
            "/api/v1/admin/applications/{applicationId}/status-history";

    @Autowired private MockMvc mockMvc;

    @Autowired private PlatformTransactionManager transactionManager;
    @Autowired private UserRepository userRepository;
    @Autowired private JobRepository jobRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ApplicationRepository applicationRepository;
    @Autowired private ParsedResumeRepository parsedResumeRepository;
    @Autowired private ApplicationStatusHistoryRepository applicationStatusHistoryRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    @Test
    void updateStatus_withOwnerHrAndReviewedResume_shouldWriteHistoryAndAudit() throws Exception {
        User hr = createUser("hr.status@example.com", UserRole.HR);
        User candidate = createUser("candidate.status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value("ACCEPTED"));

        mockMvc.perform(
                        get(HR_HISTORY_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.data[0].fromStatus").value("PENDING"))
                .andExpect(jsonPath("$.data[0].toStatus").value("ACCEPTED"))
                .andExpect(jsonPath("$.data[0].changedByUserId").value(hr.getId()))
                .andExpect(jsonPath("$.data[0].changedAt").isNotEmpty());

        Application savedApplication =
                applicationRepository.findById(application.getId()).orElseThrow();
        assertEquals(ApplicationStatus.ACCEPTED, savedApplication.getStatus());
        assertEquals(1L, savedApplication.getVersion());
        assertEquals(hr.getId(), savedApplication.getReviewedBy().getId());
        assertEquals(1, applicationStatusHistoryRepository.count());
        assertEquals(
                1,
                auditLogRepository.findAll().stream()
                        .filter(log -> log.getAction() == AuditAction.APPLICATION_STATUS_CHANGED)
                        .count());
    }

    @Test
    void updateStatus_withInvalidEnum_shouldReturnMalformedRequestWithoutSideEffects()
            throws Exception {
        User hr = createUser("hr.invalid-status@example.com", UserRole.HR);
        User candidate = createUser("candidate.invalid-status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"NOT_A_STATUS\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("REQUEST_MALFORMED"));

        assertEquals(
                ApplicationStatus.PENDING,
                applicationRepository.findById(application.getId()).orElseThrow().getStatus());
        assertEquals(0, applicationStatusHistoryRepository.count());
        assertEquals(0, auditLogRepository.count());
    }

    @Test
    void updateStatus_withOwnerHr_shouldNotLeaveAcceptedTerminalState() throws Exception {
        User hr = createUser("hr.terminal-status@example.com", UserRole.HR);
        User candidate = createUser("candidate.terminal-status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value("ACCEPTED"));

        Application acceptedApplication =
                applicationRepository.findById(application.getId()).orElseThrow();
        Instant reviewedAt = acceptedApplication.getReviewedAt();
        Long reviewedById = acceptedApplication.getReviewedBy().getId();

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.error.message")
                                .value(
                                        "Application status cannot change from ACCEPTED to REJECTED"));

        Application savedApplication =
                applicationRepository.findById(application.getId()).orElseThrow();
        assertEquals(ApplicationStatus.ACCEPTED, savedApplication.getStatus());
        assertEquals(reviewedById, savedApplication.getReviewedBy().getId());
        assertEquals(reviewedAt, savedApplication.getReviewedAt());
        assertEquals(1, applicationStatusHistoryRepository.count());
        assertEquals(
                1,
                auditLogRepository.findAll().stream()
                        .filter(log -> log.getAction() == AuditAction.APPLICATION_STATUS_CHANGED)
                        .count());
    }

    @Test
    void updateStatus_withPendingReviewResume_shouldReturnBadRequestWithoutHistory()
            throws Exception {
        User hr = createUser("hr.pending-review@example.com", UserRole.HR);
        User candidate = createUser("candidate.pending-review@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.PENDING_REVIEW);

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Parsed resume must be reviewed before changing status"));

        assertEquals(
                ApplicationStatus.PENDING,
                applicationRepository.findById(application.getId()).orElseThrow().getStatus());
        assertEquals(0, applicationStatusHistoryRepository.count());
        assertEquals(0, auditLogRepository.count());
    }

    @Test
    void updateStatus_withAnotherHr_shouldReturnNotFound() throws Exception {
        User ownerHr = createUser("hr.owner-status@example.com", UserRole.HR);
        User anotherHr = createUser("hr.other-status@example.com", UserRole.HR);
        User candidate = createUser("candidate.owner-status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(ownerHr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isNotFound());

        assertEquals(
                ApplicationStatus.PENDING,
                applicationRepository.findById(application.getId()).orElseThrow().getStatus());
        assertEquals(0, applicationStatusHistoryRepository.count());
    }

    @Test
    void updateStatus_withCandidateToken_shouldReturnForbidden() throws Exception {
        User hr = createUser("hr.forbidden-status@example.com", UserRole.HR);
        User candidate = createUser("candidate.forbidden-status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isForbidden());

        assertEquals(0, applicationStatusHistoryRepository.count());
    }

    @Test
    void updateStatus_withAdmin_shouldChangeAnyApplicationStatus() throws Exception {
        User admin = createUser("admin.status@example.com", UserRole.ADMIN);
        User hr = createUser("hr.admin-status@example.com", UserRole.HR);
        User candidate = createUser("candidate.admin-status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(ADMIN_STATUS_PATH, application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value("REJECTED"));

        assertEquals(
                ApplicationStatus.REJECTED,
                applicationRepository.findById(application.getId()).orElseThrow().getStatus());
        assertEquals(
                admin.getId(),
                applicationStatusHistoryRepository.findAll().getFirst().getChangedBy().getId());
    }

    @Test
    void updateStatus_withAdmin_shouldNotLeaveRejectedTerminalState() throws Exception {
        User admin = createUser("admin.terminal-status@example.com", UserRole.ADMIN);
        User hr = createUser("hr.admin-terminal-status@example.com", UserRole.HR);
        User candidate =
                createUser("candidate.admin-terminal-status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(ADMIN_STATUS_PATH, application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value("REJECTED"));

        Application rejectedApplication =
                applicationRepository.findById(application.getId()).orElseThrow();
        Instant reviewedAt = rejectedApplication.getReviewedAt();
        Long reviewedById = rejectedApplication.getReviewedBy().getId();

        mockMvc.perform(
                        patch(ADMIN_STATUS_PATH, application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.error.message")
                                .value(
                                        "Application status cannot change from REJECTED to ACCEPTED"));

        Application savedApplication =
                applicationRepository.findById(application.getId()).orElseThrow();
        assertEquals(ApplicationStatus.REJECTED, savedApplication.getStatus());
        assertEquals(reviewedById, savedApplication.getReviewedBy().getId());
        assertEquals(reviewedAt, savedApplication.getReviewedAt());
        assertEquals(1, applicationStatusHistoryRepository.count());
        assertEquals(
                1,
                auditLogRepository.findAll().stream()
                        .filter(log -> log.getAction() == AuditAction.APPLICATION_STATUS_CHANGED)
                        .count());
    }

    @Test
    void getStatusHistory_shouldEnforceRoleAndJobOwnership() throws Exception {
        User ownerHr = createUser("hr.history-owner@example.com", UserRole.HR);
        User anotherHr = createUser("hr.history-other@example.com", UserRole.HR);
        User candidate = createUser("candidate.history@example.com", UserRole.CANDIDATE);
        User admin = createUser("admin.history@example.com", UserRole.ADMIN);
        Application application = createApplication(ownerHr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        mockMvc.perform(
                        patch(HR_STATUS_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(ownerHr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(
                        get(HR_HISTORY_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound());

        mockMvc.perform(
                        get(HR_HISTORY_PATH, application.getJob().getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isForbidden());

        mockMvc.perform(
                        get(ADMIN_HISTORY_PATH, application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.data[0].toStatus").value("ACCEPTED"));
    }

    @Test
    void
            concurrentTransactions_withSameApplicationVersion_shouldAllowOneWriteAndRejectTwoStaleWrites()
                    throws Exception {
        User hr = createUser("hr.optimistic-lock@example.com", UserRole.HR);
        User candidate = createUser("candidate.optimistic-lock@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        assertEquals(0L, application.getVersion());

        CountDownLatch loaded = new CountDownLatch(3);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(3);
        try {
            List<Future<Boolean>> writes =
                    List.of(
                            executor.submit(
                                    concurrentApplicationWrite(
                                            application.getId(),
                                            ApplicationStatus.ACCEPTED,
                                            loaded,
                                            start)),
                            executor.submit(
                                    concurrentApplicationWrite(
                                            application.getId(),
                                            ApplicationStatus.REJECTED,
                                            loaded,
                                            start)),
                            executor.submit(
                                    concurrentApplicationWrite(
                                            application.getId(),
                                            ApplicationStatus.ACCEPTED,
                                            loaded,
                                            start)));

            assertTrue(loaded.await(5, TimeUnit.SECONDS));
            start.countDown();

            List<Boolean> results =
                    List.of(
                            writes.get(0).get(10, TimeUnit.SECONDS),
                            writes.get(1).get(10, TimeUnit.SECONDS),
                            writes.get(2).get(10, TimeUnit.SECONDS));
            assertEquals(1, results.stream().filter(Boolean::booleanValue).count());
            assertEquals(2, results.stream().filter(result -> !result).count());

            Application savedApplication =
                    applicationRepository.findById(application.getId()).orElseThrow();
            assertEquals(1L, savedApplication.getVersion());
            assertTrue(
                    List.of(ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED)
                            .contains(savedApplication.getStatus()));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void concurrentStatusDecisions_shouldWriteOneRealHistoryAndAuditTransition() throws Exception {
        User hr = createUser("hr.concurrent-status@example.com", UserRole.HR);
        User candidate = createUser("candidate.concurrent-status@example.com", UserRole.CANDIDATE);
        Application application = createApplication(hr, candidate);
        createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            String authorization = bearerTokenFor(hr);
            Future<Integer> accept =
                    executor.submit(
                            concurrentStatusUpdate(
                                    application.getJob().getId(),
                                    application.getId(),
                                    authorization,
                                    "{\"status\":\"ACCEPTED\"}",
                                    ready,
                                    start));
            Future<Integer> reject =
                    executor.submit(
                            concurrentStatusUpdate(
                                    application.getJob().getId(),
                                    application.getId(),
                                    authorization,
                                    "{\"status\":\"REJECTED\"}",
                                    ready,
                                    start));

            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();

            List<Integer> statuses =
                    List.of(accept.get(10, TimeUnit.SECONDS), reject.get(10, TimeUnit.SECONDS));
            assertEquals(1, statuses.stream().filter(statusCode -> statusCode == 200).count());
            assertEquals(
                    1,
                    statuses.stream()
                            .filter(statusCode -> statusCode == 400 || statusCode == 409)
                            .count());

            Application savedApplication =
                    applicationRepository.findById(application.getId()).orElseThrow();
            assertEquals(1L, savedApplication.getVersion());
            assertEquals(1, applicationStatusHistoryRepository.count());
            assertEquals(
                    1,
                    auditLogRepository.findAll().stream()
                            .filter(
                                    log ->
                                            log.getAction()
                                                    == AuditAction.APPLICATION_STATUS_CHANGED)
                            .count());

            var history = applicationStatusHistoryRepository.findAll().getFirst();
            assertEquals(ApplicationStatus.PENDING, history.getFromStatus());
            assertEquals(savedApplication.getStatus(), history.getToStatus());
        } finally {
            executor.shutdownNow();
        }
    }

    private User createUser(String email, UserRole role) {
        return userRepository.save(
                User.builder()
                        .email(email)
                        .passwordHash(passwordEncoder.encode(PASSWORD))
                        .role(role)
                        .isActive(true)
                        .build());
    }

    private Application createApplication(User hr, User candidate) {
        Job job =
                jobRepository.save(
                        Job.builder()
                                .hr(hr)
                                .title("Backend Engineer")
                                .description("Build backend services")
                                .requirements("Java and Spring Boot")
                                .benefits("Health insurance")
                                .location("Ho Chi Minh City")
                                .deadline(FUTURE_DEADLINE)
                                .jobStatus(JobStatus.OPEN)
                                .build());
        Resume resume =
                resumeRepository.save(
                        Resume.builder()
                                .candidate(candidate)
                                .filePath("resumes/" + candidate.getId() + "/resume.pdf")
                                .fileName("resume.pdf")
                                .fileType("PDF")
                                .fileSize(100L)
                                .parsingStatus(ParsingStatus.SUCCESS)
                                .build());
        return applicationRepository.save(
                Application.builder().candidate(candidate).job(job).resume(resume).build());
    }

    private void createParsedResume(Resume resume, ReviewStatus reviewStatus) {
        parsedResumeRepository.save(
                ParsedResume.builder()
                        .resume(resume)
                        .fullName("Demo Candidate")
                        .email("candidate@example.com")
                        .skills(JsonNodeFactory.instance.arrayNode().add("Java"))
                        .experiences(JsonNodeFactory.instance.arrayNode())
                        .educations(JsonNodeFactory.instance.arrayNode())
                        .rawText("Demo candidate resume")
                        .reviewStatus(reviewStatus)
                        .extractedAt(Instant.parse("2026-09-04T09:00:00Z"))
                        .build());
    }

    private Callable<Boolean> concurrentApplicationWrite(
            Long applicationId,
            ApplicationStatus requestedStatus,
            CountDownLatch loaded,
            CountDownLatch start) {
        return () -> {
            TransactionTemplate transactionTemplate = new TransactionTemplate(transactionManager);
            try {
                transactionTemplate.executeWithoutResult(
                        transactionStatus -> {
                            Application loadedApplication =
                                    applicationRepository.findById(applicationId).orElseThrow();
                            loaded.countDown();
                            awaitStart(
                                    start,
                                    "Concurrent application write did not receive start signal");
                            loadedApplication.setStatus(requestedStatus);
                            applicationRepository.saveAndFlush(loadedApplication);
                        });
                return true;
            } catch (OptimisticLockingFailureException exception) {
                return false;
            }
        };
    }

    private Callable<Integer> concurrentStatusUpdate(
            Long jobId,
            Long applicationId,
            String authorization,
            String requestBody,
            CountDownLatch ready,
            CountDownLatch start) {
        return () -> {
            ready.countDown();
            awaitStart(start, "Concurrent application status update did not receive start signal");
            return mockMvc.perform(
                            patch(HR_STATUS_PATH, jobId, applicationId)
                                    .header(HttpHeaders.AUTHORIZATION, authorization)
                                    .contentType(MediaType.APPLICATION_JSON)
                                    .content(requestBody))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        };
    }

    private void awaitStart(CountDownLatch start, String timeoutMessage) {
        try {
            if (!start.await(5, TimeUnit.SECONDS)) {
                throw new IllegalStateException(timeoutMessage);
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(timeoutMessage, exception);
        }
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
