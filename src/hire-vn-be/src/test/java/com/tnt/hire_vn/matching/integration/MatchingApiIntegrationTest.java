package com.tnt.hire_vn.matching.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.matching.repository.MatchingRecalculationJobRepository;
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

class MatchingApiIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String MATCHES_PATH = "/api/v1/hr/jobs/{jobId}/matches";
    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private JobRepository jobRepository;
    @Autowired private MatchingRecalculationJobRepository matchingRecalculationJobRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    @Test
    void matchingEndpoints_withOwnerHr_shouldManageConfigAndReturnAnEmptyResultPage()
            throws Exception {
        User hr = createUser("hr.matching-owner@example.com", UserRole.HR);
        Job job = createJob(hr);

        mockMvc.perform(
                        get(MATCHES_PATH + "/config", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.skillsWeight").value(50))
                .andExpect(jsonPath("$.strongThreshold").value(70));

        mockMvc.perform(
                        patch(MATCHES_PATH + "/config", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "version": 0,
                                          "skillsWeight": 45,
                                          "experienceWeight": 40,
                                          "educationWeight": 15,
                                          "strongThreshold": 75,
                                          "potentialThreshold": 55
                                        }
                                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.experienceWeight").value(40));

        mockMvc.perform(
                        post(MATCHES_PATH + "/recalculate", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.jobId").value(job.getId()))
                .andExpect(jsonPath("$.status").value("QUEUED"));

        Long recalculationJobId = matchingRecalculationJobRepository.findAll().getFirst().getId();
        mockMvc.perform(
                        get(
                                        MATCHES_PATH + "/recalculate/{recalculationJobId}",
                                        job.getId(),
                                        recalculationJobId)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(recalculationJobId))
                .andExpect(jsonPath("$.jobId").value(job.getId()));

        mockMvc.perform(
                        get(MATCHES_PATH, job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .param("page", "0")
                                .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    void matchingEndpoints_withNonOwnerHr_shouldNotExposeJobData() throws Exception {
        User owner = createUser("hr.matching-private@example.com", UserRole.HR);
        User anotherHr = createUser("hr.matching-other@example.com", UserRole.HR);
        Job job = createJob(owner);

        mockMvc.perform(
                        get(MATCHES_PATH + "/config", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound())
                .andExpect(
                        jsonPath("$.error.message").value("Job not found with id: " + job.getId()));

        mockMvc.perform(
                        get(MATCHES_PATH, job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(anotherHr)))
                .andExpect(status().isNotFound())
                .andExpect(
                        jsonPath("$.error.message").value("Job not found with id: " + job.getId()));

        Long auditCount =
                jdbcTemplate.queryForObject(
                        """
                        select count(*)
                        from audit_logs
                        where actor_id = ? and action = 'MATCH_RESULTS_VIEWED' and entity_id = ?
                        """,
                        Long.class,
                        anotherHr.getId(),
                        job.getId());
        assertEquals(0L, auditCount);
    }

    @Test
    void matchingResults_withOwnerHr_shouldIncludeCandidateFullNameAndRecordAudit()
            throws Exception {
        User hr = createUser("hr.matching-result@example.com", UserRole.HR);
        User candidate = createUser("candidate.matching-result@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr);
        jdbcTemplate.update(
                "insert into user_profiles (user_id, full_name) values (?, ?)",
                candidate.getId(),
                "Demo Candidate");
        Long resumeId =
                jdbcTemplate.queryForObject(
                        """
                        insert into resumes (candidate_id, file_path, file_name, file_type, file_size)
                        values (?, 'resumes/demo-candidate.pdf', 'demo-candidate.pdf', 'PDF', 100)
                        returning id
                        """,
                        Long.class,
                        candidate.getId());
        Long applicationId =
                jdbcTemplate.queryForObject(
                        """
                        insert into applications (candidate_id, job_id, resume_id, status)
                        values (?, ?, ?, 'PENDING')
                        returning id
                        """,
                        Long.class,
                        candidate.getId(),
                        job.getId(),
                        resumeId);
        jdbcTemplate.update(
                """
                insert into application_match_results
                    (application_id, overall_score, skills_score, experience_score, education_score,
                     match_category, matched_skills, missing_skills, explanation, source_hash,
                     config_version, calculated_at)
                values (?, 89, 90, 85, 80, 'STRONG_MATCH', '[\"Java\"]'::jsonb, '[]'::jsonb,
                        '{\"scoringVersion\":\"v1\"}'::jsonb, 'demo-source-hash', 0,
                        current_timestamp)
                """,
                applicationId);

        mockMvc.perform(
                        get(MATCHES_PATH, job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].applicationId").value(applicationId))
                .andExpect(jsonPath("$.data[0].candidateId").value(candidate.getId()))
                .andExpect(jsonPath("$.data[0].candidateFullName").value("Demo Candidate"))
                .andExpect(jsonPath("$.data[0].email").doesNotExist())
                .andExpect(jsonPath("$.data[0].phoneNumber").doesNotExist())
                .andExpect(jsonPath("$.data[0].rawText").doesNotExist());

        Long auditCount =
                jdbcTemplate.queryForObject(
                        """
                        select count(*)
                        from audit_logs
                        where actor_id = ? and action = 'MATCH_RESULTS_VIEWED' and entity_id = ?
                        """,
                        Long.class,
                        hr.getId(),
                        job.getId());
        assertEquals(1L, auditCount);
    }

    @Test
    void matchingConfig_withInvalidWeightTotal_shouldReturnBadRequest() throws Exception {
        User hr = createUser("hr.matching-invalid@example.com", UserRole.HR);
        Job job = createJob(hr);

        mockMvc.perform(
                        patch(MATCHES_PATH + "/config", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(hr))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "version": 0,
                                          "skillsWeight": 50,
                                          "experienceWeight": 30,
                                          "educationWeight": 10,
                                          "strongThreshold": 70,
                                          "potentialThreshold": 50
                                        }
                                        """))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Matching weights must total exactly 100"));
    }

    @Test
    void matchingEndpoints_withCandidateToken_shouldReturnForbidden() throws Exception {
        User hr = createUser("hr.matching-role@example.com", UserRole.HR);
        User candidate = createUser("candidate.matching-role@example.com", UserRole.CANDIDATE);
        Job job = createJob(hr);

        mockMvc.perform(
                        get(MATCHES_PATH + "/config", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isForbidden());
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

    private Job createJob(User hr) {
        return jobRepository.save(
                Job.builder()
                        .hr(hr)
                        .title("Backend Engineer")
                        .description("Build backend services")
                        .requirements("Bachelor degree and 3 years Java experience")
                        .location("Ho Chi Minh City")
                        .deadline(LocalDate.of(2099, 12, 31))
                        .jobStatus(JobStatus.OPEN)
                        .build());
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
