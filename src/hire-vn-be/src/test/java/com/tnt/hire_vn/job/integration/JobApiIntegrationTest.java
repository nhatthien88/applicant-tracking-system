package com.tnt.hire_vn.job.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.job.dto.CreateJobRequest;
import com.tnt.hire_vn.job.dto.UpdateJobRequest;
import com.tnt.hire_vn.job.dto.UpdateJobStatusRequest;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

class JobApiIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String HR_JOBS_PATH = "/api/v1/hr/jobs";
    private static final String CANDIDATE_JOBS_PATH = "/api/v1/candidate/jobs";
    private static final String PASSWORD = "Password123!";

    private static final LocalDate FUTURE_DEADLINE = LocalDate.of(2099, 12, 31);

    @Autowired private MockMvc mockMvc;

    @Autowired private JsonMapper jsonMapper;

    @Autowired private UserRepository userRepository;

    @Autowired private JobRepository jobRepository;

    @Autowired private PasswordEncoder passwordEncoder;

    @Autowired private JwtService jwtService;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    @Test
    void createJob_withActiveHrToken_shouldCreateDraftJob() throws Exception {
        // Arrange
        User hr = createUser("hr.create@example.com", UserRole.HR);

        CreateJobRequest request = validCreateJobRequest(FUTURE_DEADLINE);

        // Act + Assert API
        mockMvc.perform(
                        post(HR_JOBS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(jsonMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hrId").value(hr.getId()))
                .andExpect(jsonPath("$.title").value("Backend Java Developer"))
                .andExpect(jsonPath("$.jobStatus").value("DRAFT"))
                .andExpect(jsonPath("$.deadline").value(FUTURE_DEADLINE.toString()));

        // Assert DB
        Job job = jobRepository.findAll().stream().findFirst().orElseThrow();

        assertEquals(hr.getId(), job.getHr().getId());
        assertEquals("Backend Java Developer", job.getTitle());
        assertEquals(JobStatus.DRAFT, job.getJobStatus());
        assertEquals(FUTURE_DEADLINE, job.getDeadline());
    }

    @Test
    void createJob_withInvalidRequest_shouldReturnBadRequest() throws Exception {

        // Arrange
        User hr = createUser("hr.invalid@example.com", UserRole.HR);

        CreateJobRequest request =
                new CreateJobRequest(
                        "",
                        "Build backend services.",
                        "Java and Spring Boot.",
                        null,
                        "Ho Chi Minh City",
                        null);

        // Act + Assert
        mockMvc.perform(
                        post(HR_JOBS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(jsonMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.message").isNotEmpty())
                .andExpect(jsonPath("$.path").value(HR_JOBS_PATH));

        assertEquals(0, jobRepository.count());
    }

    @Test
    void createJob_withCandidateToken_shouldReturnForbidden() throws Exception {

        // Arrange
        User candidate = createUser("candidate.create@example.com", UserRole.CANDIDATE);

        CreateJobRequest request = validCreateJobRequest(FUTURE_DEADLINE);

        // Act + Assert
        mockMvc.perform(
                        post(HR_JOBS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(jsonMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());

        assertEquals(0, jobRepository.count());
    }

    @Test
    void getMyJobs_withHrToken_shouldReturnOnlyOwnedJobs() throws Exception {

        // Arrange
        User hr = createUser("hr.list@example.com", UserRole.HR);

        User anotherHr = createUser("hr.other@example.com", UserRole.HR);

        createJob(hr, "First Job", JobStatus.OPEN);

        createJob(hr, "Second Job", JobStatus.OPEN);

        createJob(anotherHr, "Other HR Job", JobStatus.OPEN);

        // Act + Assert
        mockMvc.perform(
                        get(HR_JOBS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .param("page", "0")
                                .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.pageSize").value(10))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].hrId").value(hr.getId()))
                .andExpect(jsonPath("$.data[1].hrId").value(hr.getId()));
    }

    @Test
    void getMyJobDetail_withOwnerToken_shouldReturnJob() throws Exception {

        // Arrange
        User hr = createUser("hr.detail@example.com", UserRole.HR);

        Job job = createJob(hr, "Owned Job", JobStatus.OPEN);

        // Act + Assert
        mockMvc.perform(
                        get(HR_JOBS_PATH + "/{jobId}", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(job.getId()))
                .andExpect(jsonPath("$.hrId").value(hr.getId()))
                .andExpect(jsonPath("$.title").value("Owned Job"));
    }

    @Test
    void getMyJobDetail_withAnotherHrToken_shouldReturnNotFound() throws Exception {

        // Arrange
        User owner = createUser("hr.owner@example.com", UserRole.HR);

        User anotherHr = createUser("hr.another@example.com", UserRole.HR);

        Job job = createJob(owner, "Private Job", JobStatus.OPEN);

        // Act + Assert
        mockMvc.perform(
                        get(HR_JOBS_PATH + "/{jobId}", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(jsonPath("$.path").value(HR_JOBS_PATH + "/" + job.getId()));
    }

    @Test
    void getAllOpenJobs_withoutAuthentication_shouldReturnOnlyOpenJobs() throws Exception {

        // Arrange
        User hr = createUser("hr.candidate-list@example.com", UserRole.HR);

        Job openJob = createJob(hr, "Open Job", JobStatus.OPEN);

        createJob(hr, "Draft Job", JobStatus.DRAFT);

        createJob(hr, "Paused Job", JobStatus.PAUSED);

        createJob(hr, "Closed Job", JobStatus.CLOSED);

        // Act + Assert
        mockMvc.perform(get(CANDIDATE_JOBS_PATH).param("page", "0").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].id").value(openJob.getId()))
                .andExpect(jsonPath("$.data[0].jobStatus").value("OPEN"));
    }

    @Test
    void getJobDetail_withOpenJobWithoutAuthentication_shouldReturnJob() throws Exception {

        // Arrange
        User hr = createUser("hr.open-detail@example.com", UserRole.HR);

        Job openJob = createJob(hr, "Open Detail Job", JobStatus.OPEN);

        // Act + Assert
        mockMvc.perform(get(CANDIDATE_JOBS_PATH + "/{jobId}", openJob.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(openJob.getId()))
                .andExpect(jsonPath("$.hrId").value(hr.getId()))
                .andExpect(jsonPath("$.title").value("Open Detail Job"))
                .andExpect(jsonPath("$.jobStatus").value("OPEN"));
    }

    @Test
    void candidateOwnedEndpoints_withoutAuthentication_shouldRemainUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/candidate/resumes"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHENTICATED"));

        mockMvc.perform(
                        post(CANDIDATE_JOBS_PATH + "/{jobId}/applications", 1L)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"resumeId\":1}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHENTICATED"));
    }

    @Test
    void getJobDetail_withClosedJob_shouldReturnNotFound() throws Exception {

        // Arrange
        User candidate = createUser("candidate.closed-detail@example.com", UserRole.CANDIDATE);

        User hr = createUser("hr.closed-detail@example.com", UserRole.HR);

        Job closedJob = createJob(hr, "Closed Job", JobStatus.CLOSED);

        // Act + Assert
        mockMvc.perform(
                        get(CANDIDATE_JOBS_PATH + "/{jobId}", closedJob.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(jsonPath("$.path").value(CANDIDATE_JOBS_PATH + "/" + closedJob.getId()));
    }

    @Test
    void updateJob_withOwnerHrToken_shouldUpdateNonClosedJob() throws Exception {
        User hr = createUser("hr.update@example.com", UserRole.HR);
        Job job = createJob(hr, "Draft Job", JobStatus.DRAFT);
        UpdateJobRequest request =
                new UpdateJobRequest(
                        job.getVersion(),
                        "Updated Backend Developer",
                        "Build resilient backend services.",
                        "Java, Spring Boot, PostgreSQL",
                        "Flexible hours",
                        "Da Nang",
                        FUTURE_DEADLINE);

        mockMvc.perform(
                        put(HR_JOBS_PATH + "/{jobId}", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(jsonMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Backend Developer"))
                .andExpect(jsonPath("$.location").value("Da Nang"))
                .andExpect(jsonPath("$.jobStatus").value("DRAFT"));

        Job updatedJob = jobRepository.findById(job.getId()).orElseThrow();
        assertEquals("Updated Backend Developer", updatedJob.getTitle());
        assertEquals("Da Nang", updatedJob.getLocation());
    }

    @Test
    void updateJob_withStaleVersion_shouldReturnConflict() throws Exception {
        User hr = createUser("hr.stale-version@example.com", UserRole.HR);
        Job job = createJob(hr, "Draft Job", JobStatus.DRAFT);
        UpdateJobRequest request =
                new UpdateJobRequest(
                        job.getVersion() + 1,
                        "Updated Backend Developer",
                        "Build resilient backend services.",
                        "Java, Spring Boot, PostgreSQL",
                        "Flexible hours",
                        "Da Nang",
                        FUTURE_DEADLINE);

        mockMvc.perform(
                        put(HR_JOBS_PATH + "/{jobId}", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(jsonMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Job has been updated. Reload it before saving changes."));

        assertEquals("Draft Job", jobRepository.findById(job.getId()).orElseThrow().getTitle());
    }

    @Test
    void updateJob_withConcurrentRequestsUsingSameVersion_shouldAllowOnlyOneWrite()
            throws Exception {
        User hr = createUser("hr.concurrent@example.com", UserRole.HR);
        Job job = createJob(hr, "Concurrent Job", JobStatus.DRAFT);
        String authorization = bearerTokenFor(hr);
        String firstRequest = updateJobRequest(job.getVersion(), "Concurrent Job One");
        String secondRequest = updateJobRequest(job.getVersion(), "Concurrent Job Two");

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> first =
                    executor.submit(
                            concurrentUpdate(
                                    job.getId(), authorization, firstRequest, ready, start));
            Future<Integer> second =
                    executor.submit(
                            concurrentUpdate(
                                    job.getId(), authorization, secondRequest, ready, start));

            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();

            List<Integer> statuses =
                    List.of(first.get(10, TimeUnit.SECONDS), second.get(10, TimeUnit.SECONDS));
            assertEquals(1, statuses.stream().filter(statusCode -> statusCode == 200).count());
            assertEquals(1, statuses.stream().filter(statusCode -> statusCode == 409).count());

            Job savedJob = jobRepository.findById(job.getId()).orElseThrow();
            assertEquals(1L, savedJob.getVersion());
            assertTrue(
                    List.of("Concurrent Job One", "Concurrent Job Two")
                            .contains(savedJob.getTitle()));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void updateJobStatus_shouldAllowOpenPauseReopenAndCloseLifecycle() throws Exception {
        User hr = createUser("hr.lifecycle@example.com", UserRole.HR);
        Job job = createJob(hr, "Lifecycle Job", JobStatus.DRAFT);

        updateStatus(hr, job.getId(), JobStatus.OPEN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobStatus").value("OPEN"));
        updateStatus(hr, job.getId(), JobStatus.PAUSED)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobStatus").value("PAUSED"));
        updateStatus(hr, job.getId(), JobStatus.OPEN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobStatus").value("OPEN"));
        updateStatus(hr, job.getId(), JobStatus.CLOSED)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobStatus").value("CLOSED"));
        updateStatus(hr, job.getId(), JobStatus.OPEN)
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Job status cannot change from CLOSED to OPEN"));

        assertEquals(
                JobStatus.CLOSED, jobRepository.findById(job.getId()).orElseThrow().getJobStatus());
    }

    private CreateJobRequest validCreateJobRequest(LocalDate deadline) {

        return new CreateJobRequest(
                "Backend Java Developer",
                "Build and maintain backend services.",
                "Java, Spring Boot, PostgreSQL.",
                "Health insurance",
                "Ho Chi Minh City",
                deadline);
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

    private org.springframework.test.web.servlet.ResultActions updateStatus(
            User hr, Long jobId, JobStatus status) throws Exception {
        Long version = jobRepository.findById(jobId).orElseThrow().getVersion();
        return mockMvc.perform(
                patch(HR_JOBS_PATH + "/{jobId}/status", jobId)
                        .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(
                                jsonMapper.writeValueAsString(
                                        new UpdateJobStatusRequest(version, status))));
    }

    private String updateJobRequest(Long version, String title) throws Exception {
        return jsonMapper.writeValueAsString(
                new UpdateJobRequest(
                        version,
                        title,
                        "Build resilient backend services.",
                        "Java, Spring Boot, PostgreSQL",
                        "Flexible hours",
                        "Da Nang",
                        FUTURE_DEADLINE));
    }

    private Callable<Integer> concurrentUpdate(
            Long jobId,
            String authorization,
            String requestBody,
            CountDownLatch ready,
            CountDownLatch start) {
        return () -> {
            ready.countDown();
            if (!start.await(5, TimeUnit.SECONDS)) {
                throw new IllegalStateException(
                        "Concurrent job update did not receive start signal");
            }
            return mockMvc.perform(
                            put(HR_JOBS_PATH + "/{jobId}", jobId)
                                    .header(HttpHeaders.AUTHORIZATION, authorization)
                                    .contentType(MediaType.APPLICATION_JSON)
                                    .content(requestBody))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        };
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
