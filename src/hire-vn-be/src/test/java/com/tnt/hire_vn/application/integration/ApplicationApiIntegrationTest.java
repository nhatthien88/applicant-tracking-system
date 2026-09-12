package com.tnt.hire_vn.application.integration;

import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.application.dto.request.ApplyJobRequest;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.audit.entity.AuditLog;
import com.tnt.hire_vn.common.audit.enums.AuditAction;
import com.tnt.hire_vn.common.audit.enums.AuditEntityType;
import com.tnt.hire_vn.common.audit.repository.AuditLogRepository;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.storage.StorageService;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

class ApplicationApiIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String PASSWORD = "Password123!";

    private static final String CANDIDATE_JOBS_PATH = "/api/v1/candidate/jobs";

    private static final String CANDIDATE_APPLICATIONS_PATH = "/api/v1/candidate/applications";

    private static final String HR_APPLICATIONS_PATH = "/api/v1/hr/jobs/{jobId}/applications";

    private static final LocalDate FUTURE_DEADLINE = LocalDate.of(2099, 12, 31);

    @Autowired private MockMvc mockMvc;

    @Autowired private JsonMapper jsonMapper;

    @Autowired private UserRepository userRepository;

    @Autowired private UserProfileRepository userProfileRepository;

    @Autowired private JobRepository jobRepository;

    @Autowired private ResumeRepository resumeRepository;

    @Autowired private ApplicationRepository applicationRepository;

    @Autowired private AuditLogRepository auditLogRepository;

    @Autowired private PasswordEncoder passwordEncoder;

    @Autowired private JwtService jwtService;

    @MockitoBean private StorageService storageService;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    // =========================================================
    // Candidate apply
    // =========================================================

    @Test
    void applyJob_withOwnedResumeAndOpenJob_shouldCreatePendingApplication() throws Exception {

        User candidate = createCandidate("candidate.apply@example.com", "Candidate Apply");

        User hr = createUser("hr.apply@example.com", UserRole.HR);

        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);

        Resume resume = createResume(candidate, "candidate-resume.pdf");

        apply(candidate, job, resume.getId())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.job.id").value(job.getId()))
                .andExpect(jsonPath("$.job.title").value("Backend Developer"))
                .andExpect(jsonPath("$.candidate.id").value(candidate.getId()))
                .andExpect(jsonPath("$.candidate.fullName").value("Candidate Apply"))
                .andExpect(jsonPath("$.resume.id").value(resume.getId()))
                .andExpect(jsonPath("$.resume.fileName").value("candidate-resume.pdf"))
                .andExpect(jsonPath("$.status").value("PENDING"));

        assertEquals(1, applicationRepository.count());

        Application application =
                applicationRepository.findAll().stream().findFirst().orElseThrow();

        assertEquals(candidate.getId(), application.getCandidate().getId());

        assertEquals(job.getId(), application.getJob().getId());

        assertEquals(resume.getId(), application.getResume().getId());

        assertEquals(ApplicationStatus.PENDING, application.getStatus());
    }

    @Test
    void applyJob_withClosedJob_shouldReturnBadRequest() throws Exception {

        User candidate = createCandidate("candidate.closed-job@example.com", "Candidate Closed");

        User hr = createUser("hr.closed-job@example.com", UserRole.HR);

        Job job = createJob(hr, "Closed Job", JobStatus.CLOSED);

        Resume resume = createResume(candidate, "candidate-resume.pdf");

        apply(candidate, job, resume.getId())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.message").value("Job is not open for applications"));

        assertEquals(0, applicationRepository.count());
    }

    @Test
    void applyJob_withResumeOwnedByAnotherCandidate_shouldReturnNotFound() throws Exception {

        User candidate = createCandidate("candidate.apply-owner@example.com", "Candidate Apply");

        User anotherCandidate = createCandidate("candidate.other@example.com", "Candidate Other");

        User hr = createUser("hr.resume-owner@example.com", UserRole.HR);

        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);

        Resume anotherCandidatesResume = createResume(anotherCandidate, "private-resume.pdf");

        apply(candidate, job, anotherCandidatesResume.getId())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value(
                                        "Resume not found with id: "
                                                + anotherCandidatesResume.getId()));

        assertEquals(0, applicationRepository.count());
    }

    @Test
    void applyJob_whenAlreadyApplied_shouldReturnConflict() throws Exception {

        User candidate = createCandidate("candidate.duplicate@example.com", "Candidate Duplicate");

        User hr = createUser("hr.duplicate@example.com", UserRole.HR);

        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);

        Resume resume = createResume(candidate, "candidate-resume.pdf");

        apply(candidate, job, resume.getId()).andExpect(status().isCreated());

        apply(candidate, job, resume.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error.code").value("CONFLICT"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Candidate has already applied to this job"));

        assertEquals(1, applicationRepository.count());
    }

    @Test
    void applyJob_withoutResumeId_shouldReturnBadRequest() throws Exception {

        User candidate = createCandidate("candidate.invalid@example.com", "Candidate Invalid");

        User hr = createUser("hr.invalid@example.com", UserRole.HR);

        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);

        apply(candidate, job, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.message").isNotEmpty())
                .andExpect(
                        jsonPath("$.path")
                                .value(CANDIDATE_JOBS_PATH + "/" + job.getId() + "/applications"));

        assertEquals(0, applicationRepository.count());
    }

    @Test
    void applyJob_withHrToken_shouldReturnForbidden() throws Exception {

        User hr = createUser("hr.candidate-api@example.com", UserRole.HR);

        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);

        apply(hr, job, 999L).andExpect(status().isForbidden());

        assertEquals(0, applicationRepository.count());
    }

    @Test
    void getMyApplications_shouldReturnOnlyAuthenticatedCandidateApplications() throws Exception {
        User candidate = createCandidate("candidate.my-applications@example.com", "Candidate Mine");
        User anotherCandidate =
                createCandidate("candidate.another-applications@example.com", "Candidate Another");
        User hr = createUser("hr.my-applications@example.com", UserRole.HR);
        Job firstJob = createJob(hr, "First Job", JobStatus.OPEN);
        Job secondJob = createJob(hr, "Second Job", JobStatus.OPEN);

        Application firstApplication =
                createApplication(candidate, firstJob, createResume(candidate, "first.pdf"));
        Application secondApplication =
                createApplication(candidate, secondJob, createResume(candidate, "second.pdf"));
        createApplication(
                anotherCandidate,
                firstJob,
                createResume(anotherCandidate, "another-candidate.pdf"));

        mockMvc.perform(
                        get(CANDIDATE_APPLICATIONS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate))
                                .param("page", "0")
                                .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(
                        jsonPath("$.data[?(@.id == " + firstApplication.getId() + ")]")
                                .isNotEmpty())
                .andExpect(
                        jsonPath("$.data[?(@.id == " + secondApplication.getId() + ")]")
                                .isNotEmpty())
                .andExpect(jsonPath("$.data[0].job.id").isNotEmpty())
                .andExpect(jsonPath("$.data[0].status").value("PENDING"));
    }

    @Test
    void getMyApplicationDetail_forAnotherCandidateApplication_shouldReturnNotFound()
            throws Exception {
        User candidate = createCandidate("candidate.own-detail@example.com", "Candidate Own");
        User anotherCandidate =
                createCandidate("candidate.other-detail@example.com", "Candidate Other");
        User hr = createUser("hr.own-detail@example.com", UserRole.HR);
        Job job = createJob(hr, "Private Job", JobStatus.OPEN);
        Application anotherApplication =
                createApplication(
                        anotherCandidate,
                        job,
                        createResume(anotherCandidate, "private-application.pdf"));

        mockMvc.perform(
                        get(
                                        CANDIDATE_APPLICATIONS_PATH + "/{applicationId}",
                                        anotherApplication.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isNotFound())
                .andExpect(
                        jsonPath("$.error.message")
                                .value(
                                        "Application not found with id: "
                                                + anotherApplication.getId()));
    }

    @Test
    void getApplicationsByJob_withOwnerHrToken_shouldReturnOnlyRequestedJobApplications()
            throws Exception {

        User hr = createUser("hr.application-list@example.com", UserRole.HR);

        Job targetJob = createJob(hr, "Backend Developer", JobStatus.OPEN);

        Job anotherJob = createJob(hr, "Frontend Developer", JobStatus.OPEN);

        User candidateOne = createCandidate("candidate.one@example.com", "Candidate One");

        User candidateTwo = createCandidate("candidate.two@example.com", "Candidate Two");

        User candidateThree = createCandidate("candidate.three@example.com", "Candidate Three");

        Application applicationOne =
                createApplication(
                        candidateOne, targetJob, createResume(candidateOne, "candidate-one.pdf"));

        Application applicationTwo =
                createApplication(
                        candidateTwo, targetJob, createResume(candidateTwo, "candidate-two.pdf"));

        createApplication(
                candidateThree, anotherJob, createResume(candidateThree, "candidate-three.pdf"));

        mockMvc.perform(
                        get(HR_APPLICATIONS_PATH, targetJob.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .param("page", "0")
                                .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.pageSize").value(10))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(
                        jsonPath("$.data[?(@.candidateId == " + candidateOne.getId() + ")]")
                                .isNotEmpty())
                .andExpect(
                        jsonPath("$.data[?(@.candidateId == " + candidateTwo.getId() + ")]")
                                .isNotEmpty())
                .andExpect(
                        jsonPath("$.data[?(@.candidateId == " + candidateThree.getId() + ")]")
                                .isEmpty());

        assertEquals(3, applicationRepository.count());

        assertEquals(ApplicationStatus.PENDING, applicationOne.getStatus());

        assertEquals(ApplicationStatus.PENDING, applicationTwo.getStatus());

        AuditLog auditLog = auditLogRepository.findAll().getFirst();
        assertEquals(AuditAction.JOB_APPLICATIONS_VIEWED, auditLog.getAction());
        assertEquals(AuditEntityType.JOB, auditLog.getEntityType());
        assertEquals(targetJob.getId(), auditLog.getEntityId());
        assertEquals(hr.getId(), auditLog.getActor().getId());
        assertEquals(2, auditLog.getMetadata().path("returnedApplicationCount").asInt());
    }

    @Test
    void getApplicationsByJob_withAnotherHrToken_shouldReturnNotFound() throws Exception {

        User owner = createUser("hr.owner@example.com", UserRole.HR);

        User anotherHr = createUser("hr.other@example.com", UserRole.HR);

        Job job = createJob(owner, "Private Job", JobStatus.OPEN);

        mockMvc.perform(
                        get(HR_APPLICATIONS_PATH, job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(
                        jsonPath("$.error.message").value("Job not found with id: " + job.getId()))
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/v1/hr/jobs/" + job.getId() + "/applications"));
    }

    @Test
    void getApplicationsByJob_withCandidateToken_shouldReturnForbidden() throws Exception {

        User candidate = createCandidate("candidate.forbidden@example.com", "Candidate Forbidden");

        User hr = createUser("hr.forbidden@example.com", UserRole.HR);

        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);

        mockMvc.perform(
                        get(HR_APPLICATIONS_PATH, job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isForbidden());
    }

    @Test
    void getApplicationDetail_withOwnerHrToken_shouldReturnApplicationDetail() throws Exception {

        User hr = createUser("hr.application-detail@example.com", UserRole.HR);

        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);

        User candidate = createCandidate("candidate.detail@example.com", "Candidate Detail");

        Resume resume = createResume(candidate, "candidate-detail.pdf");

        Application application = createApplication(candidate, job, resume);

        mockMvc.perform(
                        get(
                                        HR_APPLICATIONS_PATH + "/{applicationId}",
                                        job.getId(),
                                        application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(application.getId()))
                .andExpect(jsonPath("$.job.id").value(job.getId()))
                .andExpect(jsonPath("$.candidate.id").value(candidate.getId()))
                .andExpect(jsonPath("$.candidate.fullName").value("Candidate Detail"))
                .andExpect(jsonPath("$.resume.id").value(resume.getId()))
                .andExpect(jsonPath("$.status").value("PENDING"));

        AuditLog auditLog = auditLogRepository.findAll().getFirst();
        assertEquals(AuditAction.APPLICATION_VIEWED, auditLog.getAction());
        assertEquals(AuditEntityType.APPLICATION, auditLog.getEntityType());
        assertEquals(application.getId(), auditLog.getEntityId());
        assertEquals(job.getId(), auditLog.getMetadata().path("jobId").asLong());
    }

    @Test
    void getApplicationDetail_withAnotherHrToken_shouldReturnNotFound() throws Exception {

        User owner = createUser("hr.detail-owner@example.com", UserRole.HR);

        User anotherHr = createUser("hr.detail-other@example.com", UserRole.HR);

        Job job = createJob(owner, "Private Job", JobStatus.OPEN);

        User candidate =
                createCandidate("candidate.private-detail@example.com", "Private Candidate");

        Application application =
                createApplication(candidate, job, createResume(candidate, "private-detail.pdf"));

        mockMvc.perform(
                        get(
                                        HR_APPLICATIONS_PATH + "/{applicationId}",
                                        job.getId(),
                                        application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Application not found with id: " + application.getId()))
                .andExpect(
                        jsonPath("$.path")
                                .value(
                                        "/api/v1/hr/jobs/"
                                                + job.getId()
                                                + "/applications/"
                                                + application.getId()));
    }

    @Test
    void getApplicationDetail_withApplicationFromAnotherJob_shouldReturnNotFound()
            throws Exception {

        User hr = createUser("hr.job-scope@example.com", UserRole.HR);

        Job firstJob = createJob(hr, "First Job", JobStatus.OPEN);

        Job secondJob = createJob(hr, "Second Job", JobStatus.OPEN);

        User candidate = createCandidate("candidate.job-scope@example.com", "Scoped Candidate");

        Application application =
                createApplication(
                        candidate, firstJob, createResume(candidate, "scoped-resume.pdf"));

        /*
         * Application belongs to firstJob, but request intentionally
         * puts its ID under secondJob.
         */
        mockMvc.perform(
                        get(
                                        HR_APPLICATIONS_PATH + "/{applicationId}",
                                        secondJob.getId(),
                                        application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Application not found with id: " + application.getId()));
    }

    @Test
    void getApplicationResume_withOwnerHrToken_shouldStreamPdfAndWriteAudit() throws Exception {
        // Arrange
        byte[] expectedContent = "%PDF-1.4 test resume".getBytes(StandardCharsets.UTF_8);
        User hr = createUser("hr.resume-view@example.com", UserRole.HR);
        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);
        User candidate =
                createCandidate("candidate.resume-view@example.com", "Candidate Resume View");
        Resume resume = createResume(candidate, "candidate-resume.pdf");
        Application application = createApplication(candidate, job, resume);

        when(storageService.download(resume.getFilePath()))
                .thenReturn(new ByteArrayInputStream(expectedContent));

        // Act + Assert
        mockMvc.perform(
                        get(
                                        HR_APPLICATIONS_PATH + "/{applicationId}/resume",
                                        job.getId(),
                                        application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, startsWith("inline")))
                .andExpect(content().bytes(expectedContent));

        AuditLog auditLog = auditLogRepository.findAll().getFirst();
        assertEquals(AuditAction.RESUME_VIEWED, auditLog.getAction());
        assertEquals(AuditEntityType.RESUME, auditLog.getEntityType());
        assertEquals(resume.getId(), auditLog.getEntityId());
        assertEquals(application.getId(), auditLog.getMetadata().path("applicationId").asLong());
        assertEquals(job.getId(), auditLog.getMetadata().path("jobId").asLong());
        verify(storageService).download(resume.getFilePath());
    }

    @Test
    void getApplicationResume_withAnotherHrToken_shouldReturnNotFoundWithoutStorageOrAudit()
            throws Exception {
        // Arrange
        User owner = createUser("hr.resume-owner@example.com", UserRole.HR);
        User anotherHr = createUser("hr.resume-other@example.com", UserRole.HR);
        Job job = createJob(owner, "Private Job", JobStatus.OPEN);
        User candidate =
                createCandidate("candidate.resume-private@example.com", "Candidate Private");
        Application application =
                createApplication(candidate, job, createResume(candidate, "private-resume.pdf"));

        // Act + Assert
        mockMvc.perform(
                        get(
                                        HR_APPLICATIONS_PATH + "/{applicationId}/resume",
                                        job.getId(),
                                        application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"));

        assertEquals(0, auditLogRepository.count());
        verify(storageService, never()).download(anyString());
    }

    @Test
    void getApplicationResume_withCandidateToken_shouldReturnForbiddenWithoutStorageOrAudit()
            throws Exception {
        // Arrange
        User hr = createUser("hr.resume-role@example.com", UserRole.HR);
        Job job = createJob(hr, "Backend Developer", JobStatus.OPEN);
        User candidate =
                createCandidate("candidate.resume-role@example.com", "Candidate Resume Role");
        Application application =
                createApplication(
                        candidate, job, createResume(candidate, "candidate-role-resume.pdf"));

        // Act + Assert
        mockMvc.perform(
                        get(
                                        HR_APPLICATIONS_PATH + "/{applicationId}/resume",
                                        job.getId(),
                                        application.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isForbidden());

        assertEquals(0, auditLogRepository.count());
        verify(storageService, never()).download(anyString());
    }

    // =========================================================
    // Helpers
    // =========================================================

    private ResultActions apply(User authenticatedUser, Job job, Long resumeId) throws Exception {

        ApplyJobRequest request = new ApplyJobRequest(resumeId);

        return mockMvc.perform(
                post(CANDIDATE_JOBS_PATH + "/{jobId}/applications", job.getId())
                        .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(authenticatedUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(request)));
    }

    private User createCandidate(String email, String fullName) {

        User candidate = createUser(email, UserRole.CANDIDATE);

        createProfile(candidate, fullName);

        return candidate;
    }

    private User createUser(String email, UserRole role) {

        User user =
                User.builder()
                        .email(email)
                        .passwordHash(passwordEncoder.encode(PASSWORD))
                        .role(role)
                        .isActive(true)
                        .build();

        return userRepository.save(user);
    }

    private void createProfile(User user, String fullName) {

        UserProfile profile = UserProfile.builder().user(user).fullName(fullName).build();

        userProfileRepository.save(profile);
    }

    private Job createJob(User hr, String title, JobStatus status) {

        Job job =
                Job.builder()
                        .hr(hr)
                        .title(title)
                        .description("Build backend services.")
                        .requirements("Java and Spring Boot.")
                        .benefits("Health insurance")
                        .location("Ho Chi Minh City")
                        .deadline(FUTURE_DEADLINE)
                        .jobStatus(status)
                        .build();

        return jobRepository.save(job);
    }

    private Resume createResume(User candidate, String fileName) {

        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/" + candidate.getId() + "/" + fileName)
                        .fileName(fileName)
                        .fileType("PDF")
                        .fileSize(100L)
                        .parsingStatus(ParsingStatus.PENDING)
                        .build();

        return resumeRepository.save(resume);
    }

    private Application createApplication(User candidate, Job job, Resume resume) {

        Application application =
                Application.builder().candidate(candidate).job(job).resume(resume).build();

        return applicationRepository.save(application);
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
