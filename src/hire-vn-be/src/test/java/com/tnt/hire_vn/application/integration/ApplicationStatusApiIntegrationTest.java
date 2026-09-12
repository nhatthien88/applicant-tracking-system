package com.tnt.hire_vn.application.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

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
        assertEquals(hr.getId(), savedApplication.getReviewedBy().getId());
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

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
