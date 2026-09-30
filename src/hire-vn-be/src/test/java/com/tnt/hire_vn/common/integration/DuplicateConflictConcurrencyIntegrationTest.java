package com.tnt.hire_vn.common.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;

import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.CyclicBarrier;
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
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

class DuplicateConflictConcurrencyIntegrationTest extends AbstractPostgresIntegrationTest {
    private static final String REGISTER_PATH = "/api/v1/auth/register";
    private static final String ADMIN_USERS_PATH = "/api/v1/admin/users";
    private static final String CANDIDATE_JOBS_PATH = "/api/v1/candidate/jobs";
    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JobRepository jobRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserProfileRepository userProfileRepository;

    @MockitoSpyBean private UserRepository userRepository;
    @MockitoSpyBean private ApplicationRepository applicationRepository;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
        reset(userRepository, applicationRepository);
    }

    @Test
    void register_concurrentlyWithSameEmail_shouldReturnOneCreatedOneConflictAndPersistOneUser()
            throws Exception {
        String email = "candidate.concurrent@example.com";
        CyclicBarrier preCheckBarrier = new CyclicBarrier(2);
        doAnswer(invocation -> awaitBarrierAndReturnFalse(preCheckBarrier))
                .when(userRepository)
                .existsByEmail(email);

        List<Integer> statuses = executeConcurrently(() -> register(email), () -> register(email));

        assertOneCreatedAndOneConflict(statuses);
        assertEquals(1, userRepository.count());
        assertEquals(1, userProfileRepository.count());
    }

    @Test
    void
            createStaffUser_concurrentlyWithSameEmail_shouldReturnOneCreatedOneConflictAndPersistOneUser()
                    throws Exception {
        User admin = createUser("admin.concurrent@example.com", "Admin", UserRole.ADMIN);
        String email = "staff.concurrent@example.com";
        CyclicBarrier preCheckBarrier = new CyclicBarrier(2);
        doAnswer(invocation -> awaitBarrierAndReturnFalse(preCheckBarrier))
                .when(userRepository)
                .existsByEmail(email);

        List<Integer> statuses =
                executeConcurrently(
                        () -> createStaffUser(admin, email), () -> createStaffUser(admin, email));

        assertOneCreatedAndOneConflict(statuses);
        assertEquals(2, userRepository.count());
        assertEquals(2, userProfileRepository.count());
    }

    @Test
    void
            applyJob_concurrentlyForSameCandidateAndJob_shouldReturnOneCreatedOneConflictAndPersistOneApplication()
                    throws Exception {
        User hr = createUser("hr.concurrent@example.com", "HR", UserRole.HR);
        User candidate =
                createUser(
                        "candidate.apply.concurrent@example.com", "Candidate", UserRole.CANDIDATE);
        Job job = createJob(hr);
        Resume resume = createResume(candidate);
        CyclicBarrier preCheckBarrier = new CyclicBarrier(2);
        doAnswer(invocation -> awaitBarrierAndReturnFalse(preCheckBarrier))
                .when(applicationRepository)
                .existsByJob_IdAndCandidate_Id(job.getId(), candidate.getId());

        List<Integer> statuses =
                executeConcurrently(
                        () -> apply(candidate, job, resume), () -> apply(candidate, job, resume));

        assertOneCreatedAndOneConflict(statuses);
        assertEquals(1, applicationRepository.count());
    }

    private List<Integer> executeConcurrently(Callable<Integer> first, Callable<Integer> second)
            throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> firstResult = executor.submit(awaitStart(start, first));
            Future<Integer> secondResult = executor.submit(awaitStart(start, second));
            start.countDown();
            return List.of(
                    firstResult.get(10, TimeUnit.SECONDS), secondResult.get(10, TimeUnit.SECONDS));
        } finally {
            executor.shutdownNow();
        }
    }

    private Callable<Integer> awaitStart(CountDownLatch start, Callable<Integer> action) {
        return () -> {
            if (!start.await(5, TimeUnit.SECONDS)) {
                throw new IllegalStateException("Concurrent request did not start in time");
            }
            return action.call();
        };
    }

    private boolean awaitBarrierAndReturnFalse(CyclicBarrier barrier) throws Exception {
        barrier.await(5, TimeUnit.SECONDS);
        return false;
    }

    private void assertOneCreatedAndOneConflict(List<Integer> statuses) {
        assertEquals(1, statuses.stream().filter(status -> status == 201).count());
        assertEquals(1, statuses.stream().filter(status -> status == 409).count());
    }

    private int register(String email) throws Exception {
        return mockMvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                                        REGISTER_PATH)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "fullName": "Concurrent Candidate",
                                          "email": "%s",
                                          "password": "Password123!"
                                        }
                                        """
                                                .formatted(email)))
                .andReturn()
                .getResponse()
                .getStatus();
    }

    private int createStaffUser(User admin, String email) throws Exception {
        return mockMvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                                        ADMIN_USERS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "fullName": "Concurrent Staff",
                                          "email": "%s",
                                          "password": "Password123!",
                                          "role": "HR"
                                        }
                                        """
                                                .formatted(email)))
                .andReturn()
                .getResponse()
                .getStatus();
    }

    private int apply(User candidate, Job job, Resume resume) throws Exception {
        return mockMvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                                        CANDIDATE_JOBS_PATH + "/{jobId}/applications", job.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"resumeId\":%d}".formatted(resume.getId())))
                .andReturn()
                .getResponse()
                .getStatus();
    }

    private User createUser(String email, String fullName, UserRole role) {
        User user =
                userRepository.save(
                        User.builder()
                                .email(email)
                                .passwordHash(passwordEncoder.encode(PASSWORD))
                                .role(role)
                                .isActive(true)
                                .build());
        userProfileRepository.save(UserProfile.builder().user(user).fullName(fullName).build());
        return user;
    }

    private Job createJob(User hr) {
        return jobRepository.save(
                Job.builder()
                        .hr(hr)
                        .title("Concurrent Job")
                        .description("Build backend services.")
                        .requirements("Java")
                        .benefits("Health insurance")
                        .location("Ho Chi Minh City")
                        .deadline(LocalDate.now().plusDays(7))
                        .jobStatus(JobStatus.OPEN)
                        .build());
    }

    private Resume createResume(User candidate) {
        return resumeRepository.save(
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/" + candidate.getId() + "/concurrent.pdf")
                        .fileName("concurrent.pdf")
                        .fileType("PDF")
                        .fileSize(100L)
                        .parsingStatus(ParsingStatus.PENDING)
                        .build());
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
