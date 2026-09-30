package com.tnt.hire_vn.resume.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.audit.enums.AuditAction;
import com.tnt.hire_vn.common.audit.repository.AuditLogRepository;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.matching.repository.MatchingRecalculationJobRepository;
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

class ResumeReviewApiIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String PASSWORD = "Password123!";
    private static final String REVIEW_PATH =
            "/api/v1/hr/jobs/{jobId}/applications/{applicationId}/parsed-resume";
    private static final LocalDate FUTURE_DEADLINE = LocalDate.of(2099, 12, 31);

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private JobRepository jobRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ApplicationRepository applicationRepository;
    @Autowired private ParsedResumeRepository parsedResumeRepository;
    @Autowired private MatchingRecalculationJobRepository matchingRecalculationJobRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    @Test
    void reviewParsedResume_withOwnerHr_shouldKeepSourceTraceAndWriteAuditEvents()
            throws Exception {
        User hr = createUser("hr.review@example.com", UserRole.HR);
        User candidate = createUser("candidate.review@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr, "Backend Engineer");
        Resume resume = createResume(candidate);
        Application application = createApplication(candidate, job, resume);
        ParsedResume parsedResume = createParsedResume(resume);

        mockMvc.perform(
                        get(REVIEW_PATH, job.getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(parsedResume.getId()))
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.reviewStatus").value("PENDING_REVIEW"))
                .andExpect(
                        jsonPath("$.extractionResult.fullName.sourceText").value("Nguyen Van An"))
                .andExpect(jsonPath("$.extractionResult.skills[0].sourceText").value("Java"))
                .andExpect(
                        jsonPath("$.extractionResult.experiences[0].company.sourceText")
                                .value("TNT"))
                .andExpect(
                        jsonPath("$.extractionResult.educations[0].school.sourceText")
                                .value("UIT"));

        mockMvc.perform(
                        patch(REVIEW_PATH, job.getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(reviewRequest(0)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.fullName").value("Nguyen Van An Reviewed"))
                .andExpect(jsonPath("$.reviewStatus").value("REVIEWED"))
                .andExpect(jsonPath("$.reviewedAt").isNotEmpty())
                .andExpect(jsonPath("$.matchingRecalculationJob.jobId").value(job.getId()))
                .andExpect(jsonPath("$.matchingRecalculationJob.id").isNumber())
                .andExpect(
                        jsonPath("$.extractionResult.fullName.sourceText").value("Nguyen Van An"))
                .andExpect(jsonPath("$.extractionResult.skills[0].sourceText").value("Java"))
                .andExpect(
                        jsonPath("$.extractionResult.experiences[0].company.sourceText")
                                .value("TNT"))
                .andExpect(
                        jsonPath("$.extractionResult.educations[0].school.sourceText")
                                .value("UIT"));

        ParsedResume reviewedResume =
                parsedResumeRepository.findById(parsedResume.getId()).orElseThrow();
        assertEquals(ReviewStatus.REVIEWED, reviewedResume.getReviewStatus());
        assertEquals("Nguyen Van An Reviewed", reviewedResume.getFullName());
        assertEquals(
                "Nguyen Van An",
                reviewedResume.getExtractionResult().path("fullName").path("sourceText").asText());
        assertEquals(1, matchingRecalculationJobRepository.count());
        assertEquals(
                1,
                auditLogRepository.findAll().stream()
                        .filter(log -> log.getAction() == AuditAction.PARSED_RESUME_VIEWED)
                        .count());
        assertEquals(
                1,
                auditLogRepository.findAll().stream()
                        .filter(log -> log.getAction() == AuditAction.PARSED_RESUME_REVIEWED)
                        .count());
    }

    @Test
    void getParsedResumeForReview_withAnotherHr_shouldReturnNotFoundWithoutAuditEvent()
            throws Exception {
        User ownerHr = createUser("hr.owner-review@example.com", UserRole.HR);
        User anotherHr = createUser("hr.other-review@example.com", UserRole.HR);
        User candidate = createUser("candidate.owner-review@example.com", UserRole.CANDIDATE);
        Job job = createJob(ownerHr, "Private Backend Engineer");
        Resume resume = createResume(candidate);
        Application application = createApplication(candidate, job, resume);
        createParsedResume(resume);

        mockMvc.perform(
                        get(REVIEW_PATH, job.getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound())
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Application not found with id: " + application.getId()));

        assertEquals(0, auditLogRepository.count());
    }

    @Test
    void reviewParsedResume_withCandidateToken_shouldReturnForbidden() throws Exception {
        User hr = createUser("hr.review-forbidden@example.com", UserRole.HR);
        User candidate = createUser("candidate.review-forbidden@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr, "Backend Engineer");
        Resume resume = createResume(candidate);
        Application application = createApplication(candidate, job, resume);
        createParsedResume(resume);

        mockMvc.perform(
                        patch(REVIEW_PATH, job.getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(reviewRequest(0)))
                .andExpect(status().isForbidden());

        assertEquals(0, auditLogRepository.count());
    }

    @Test
    void reviewParsedResume_withWrongVersionType_shouldReturnMalformedRequestWithoutSideEffects()
            throws Exception {
        User hr = createUser("hr.review-wrong-version@example.com", UserRole.HR);
        User candidate =
                createUser("candidate.review-wrong-version@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr, "Backend Engineer");
        Resume resume = createResume(candidate);
        Application application = createApplication(candidate, job, resume);
        ParsedResume parsedResume = createParsedResume(resume);

        mockMvc.perform(
                        patch(REVIEW_PATH, job.getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"version\":\"not-a-number\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("REQUEST_MALFORMED"));

        assertReviewWasNotProcessed(parsedResume);
    }

    @Test
    void reviewParsedResume_withMalformedJson_shouldReturnMalformedRequestWithoutSideEffects()
            throws Exception {
        User hr = createUser("hr.review-malformed@example.com", UserRole.HR);
        User candidate = createUser("candidate.review-malformed@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr, "Backend Engineer");
        Resume resume = createResume(candidate);
        Application application = createApplication(candidate, job, resume);
        ParsedResume parsedResume = createParsedResume(resume);

        mockMvc.perform(
                        patch(REVIEW_PATH, job.getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"version\":"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("REQUEST_MALFORMED"));

        assertReviewWasNotProcessed(parsedResume);
    }

    @Test
    void reviewParsedResume_withPhoneNumberLongerThanDatabaseColumn_shouldFailValidation()
            throws Exception {
        User hr = createUser("hr.review-phone-length@example.com", UserRole.HR);
        User candidate =
                createUser("candidate.review-phone-length@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr, "Backend Engineer");
        Resume resume = createResume(candidate);
        Application application = createApplication(candidate, job, resume);
        ParsedResume parsedResume = createParsedResume(resume);

        mockMvc.perform(
                        patch(REVIEW_PATH, job.getId(), application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        reviewRequest(0)
                                                .replace("0901234567", "123456789012345678901")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.details[0].field").value("phoneNumber"));

        assertReviewWasNotProcessed(parsedResume);
    }

    @Test
    void reviewParsedResume_withNonNumericPathVariable_shouldFailValidationWithoutSideEffects()
            throws Exception {
        User hr = createUser("hr.review-path-type@example.com", UserRole.HR);
        User candidate = createUser("candidate.review-path-type@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr, "Backend Engineer");
        Resume resume = createResume(candidate);
        Application application = createApplication(candidate, job, resume);
        ParsedResume parsedResume = createParsedResume(resume);

        mockMvc.perform(
                        patch(REVIEW_PATH, "not-a-number", application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(reviewRequest(0)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        assertReviewWasNotProcessed(parsedResume);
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

    private Job createJob(User hr, String title) {
        return jobRepository.save(
                Job.builder()
                        .hr(hr)
                        .title(title)
                        .description("Build backend services.")
                        .requirements("Java and Spring Boot.")
                        .benefits("Health insurance")
                        .location("Ho Chi Minh City")
                        .deadline(FUTURE_DEADLINE)
                        .jobStatus(JobStatus.OPEN)
                        .build());
    }

    private Resume createResume(User candidate) {
        return resumeRepository.save(
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/" + candidate.getId() + "/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(100L)
                        .parsingStatus(ParsingStatus.SUCCESS)
                        .build());
    }

    private Application createApplication(User candidate, Job job, Resume resume) {
        return applicationRepository.save(
                Application.builder().candidate(candidate).job(job).resume(resume).build());
    }

    private ParsedResume createParsedResume(Resume resume) {
        return parsedResumeRepository.saveAndFlush(
                ParsedResume.builder()
                        .resume(resume)
                        .fullName("Nguyen Van An")
                        .email("an@example.com")
                        .phoneNumber("0901234567")
                        .summary("Original summary")
                        .skills(JsonNodeFactory.instance.arrayNode().add("Java"))
                        .experiences(
                                JsonNodeFactory.instance.arrayNode().add("Original experience"))
                        .educations(JsonNodeFactory.instance.arrayNode().add("Original education"))
                        .rawText("Original CV text")
                        .extractionResult(sourceTrace())
                        .extractionProvider("gemini")
                        .extractionModel("gemini-test")
                        .promptVersion("v1")
                        .extractedAt(Instant.parse("2026-09-04T09:00:00Z"))
                        .reviewStatus(ReviewStatus.PENDING_REVIEW)
                        .build());
    }

    private void assertReviewWasNotProcessed(ParsedResume parsedResume) {
        ParsedResume savedResume =
                parsedResumeRepository.findById(parsedResume.getId()).orElseThrow();
        assertEquals(ReviewStatus.PENDING_REVIEW, savedResume.getReviewStatus());
        assertEquals("0901234567", savedResume.getPhoneNumber());
        assertEquals(0, matchingRecalculationJobRepository.count());
        assertEquals(0, auditLogRepository.count());
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }

    private com.fasterxml.jackson.databind.JsonNode sourceTrace() {
        JsonNodeFactory json = JsonNodeFactory.instance;
        com.fasterxml.jackson.databind.node.ObjectNode trace = json.objectNode();
        trace.set("fullName", traceField("Nguyen Van An"));
        trace.set("skills", json.arrayNode().add(traceField("Java")));
        com.fasterxml.jackson.databind.node.ObjectNode experience = json.objectNode();
        experience.set("company", traceField("TNT"));
        trace.set("experiences", json.arrayNode().add(experience));
        com.fasterxml.jackson.databind.node.ObjectNode education = json.objectNode();
        education.set("school", traceField("UIT"));
        trace.set("educations", json.arrayNode().add(education));
        return trace;
    }

    private com.fasterxml.jackson.databind.node.ObjectNode traceField(String sourceText) {
        return JsonNodeFactory.instance.objectNode().put("sourceText", sourceText);
    }

    private String reviewRequest(long version) {
        return """
                {
                  "version": %d,
                  "fullName": "Nguyen Van An Reviewed",
                  "email": "an.reviewed@example.com",
                  "phoneNumber": "0901234567",
                  "summary": "Reviewed summary",
                  "skills": ["Java", "Spring Boot"],
                  "experiences": ["Backend engineer"],
                  "educations": ["Computer Science"]
                }
                """
                .formatted(version);
    }
}
