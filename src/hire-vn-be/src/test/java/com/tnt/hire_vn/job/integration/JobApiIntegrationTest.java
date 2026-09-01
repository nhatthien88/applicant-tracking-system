package com.tnt.hire_vn.job.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.job.dto.CreateJobRequest;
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
    void createJob_withActiveHrToken_shouldCreateOpenJob() throws Exception {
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
                .andExpect(jsonPath("$.jobStatus").value("OPEN"))
                .andExpect(jsonPath("$.deadline").value(FUTURE_DEADLINE.toString()));

        // Assert DB
        Job job = jobRepository.findAll().stream().findFirst().orElseThrow();

        assertEquals(hr.getId(), job.getHr().getId());
        assertEquals("Backend Java Developer", job.getTitle());
        assertEquals(JobStatus.OPEN, job.getJobStatus());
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
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").isNotEmpty())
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
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.path").value(HR_JOBS_PATH + "/" + job.getId()));
    }

    @Test
    void getAllOpenJobs_shouldReturnOnlyOpenJobs() throws Exception {

        // Arrange
        User candidate = createUser("candidate.list@example.com", UserRole.CANDIDATE);

        User hr = createUser("hr.candidate-list@example.com", UserRole.HR);

        Job openJob = createJob(hr, "Open Job", JobStatus.OPEN);

        createJob(hr, "Closed Job", JobStatus.CLOSED);

        // Act + Assert
        mockMvc.perform(
                        get(CANDIDATE_JOBS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate))
                                .param("page", "0")
                                .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].id").value(openJob.getId()))
                .andExpect(jsonPath("$.data[0].jobStatus").value("OPEN"));
    }

    @Test
    void getJobDetail_withOpenJob_shouldReturnJob() throws Exception {

        // Arrange
        User candidate = createUser("candidate.open-detail@example.com", UserRole.CANDIDATE);

        User hr = createUser("hr.open-detail@example.com", UserRole.HR);

        Job openJob = createJob(hr, "Open Detail Job", JobStatus.OPEN);

        // Act + Assert
        mockMvc.perform(
                        get(CANDIDATE_JOBS_PATH + "/{jobId}", openJob.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(openJob.getId()))
                .andExpect(jsonPath("$.hrId").value(hr.getId()))
                .andExpect(jsonPath("$.title").value("Open Detail Job"))
                .andExpect(jsonPath("$.jobStatus").value("OPEN"));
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
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.path").value(CANDIDATE_JOBS_PATH + "/" + closedJob.getId()));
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

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
