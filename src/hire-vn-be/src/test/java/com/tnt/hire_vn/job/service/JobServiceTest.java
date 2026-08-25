package com.tnt.hire_vn.job.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.common.exception.ForbiddenActionException;
import com.tnt.hire_vn.job.dto.CreateJobRequest;
import com.tnt.hire_vn.job.dto.JobResponse;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class JobServiceTest {

    @Mock private JobRepository jobRepository;

    @Mock private UserRepository userRepository;

    @InjectMocks private JobService jobService;

    @Test
    void createJob_withActiveHr_shouldCreateOpenJob() {
        Long hrId = 1L;
        LocalDate deadline = LocalDate.of(2026, 9, 30);
        User hr =
                User.builder()
                        .email("hr@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.HR)
                        .isActive(true)
                        .build();
        hr.setId(hrId);

        CreateJobRequest request =
                new CreateJobRequest(
                        " Backend Developer ",
                        " Build ATS backend ",
                        " Java and Spring Boot ",
                        " ",
                        " Ho Chi Minh City ",
                        deadline);

        when(userRepository.findById(hrId)).thenReturn(Optional.of(hr));
        when(jobRepository.save(any(Job.class)))
                .thenAnswer(
                        invocation -> {
                            Job job = invocation.getArgument(0);
                            job.setId(10L);
                            return job;
                        });

        JobResponse response = jobService.createJob(hrId, request);

        ArgumentCaptor<Job> jobCaptor = ArgumentCaptor.forClass(Job.class);
        verify(jobRepository).save(jobCaptor.capture());

        Job savedJob = jobCaptor.getValue();
        assertEquals(hr, savedJob.getHr());
        assertEquals("Backend Developer", savedJob.getTitle());
        assertEquals("Build ATS backend", savedJob.getDescription());
        assertEquals("Java and Spring Boot", savedJob.getRequirements());
        assertNull(savedJob.getBenefits());
        assertEquals("Ho Chi Minh City", savedJob.getLocation());
        assertEquals(deadline, savedJob.getDeadline());
        assertEquals(JobStatus.OPEN, savedJob.getJobStatus());

        assertEquals(10L, response.id());
        assertEquals(hrId, response.hrId());
        assertEquals("Backend Developer", response.title());
        assertEquals(JobStatus.OPEN, response.jobStatus());
    }

    @Test
    void createJob_withInactiveHr_shouldThrowForbiddenActionException() {
        Long hrId = 2L;
        User inactiveHr =
                User.builder()
                        .email("inactive-hr@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.HR)
                        .isActive(false)
                        .build();

        CreateJobRequest request =
                new CreateJobRequest(
                        "Backend Developer",
                        "Build ATS backend",
                        "Java and Spring Boot",
                        null,
                        "Ho Chi Minh City",
                        LocalDate.of(2026, 9, 30));

        when(userRepository.findById(hrId)).thenReturn(Optional.of(inactiveHr));

        ForbiddenActionException exception =
                assertThrows(
                        ForbiddenActionException.class, () -> jobService.createJob(hrId, request));

        assertEquals("Inactive HR account cannot create jobs", exception.getMessage());
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    void createJob_withCandidateUser_shouldThrowForbiddenActionException() {
        Long candidateId = 3L;
        User candidate =
                User.builder()
                        .email("candidate@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.CANDIDATE)
                        .isActive(true)
                        .build();

        CreateJobRequest request =
                new CreateJobRequest(
                        "Backend Developer",
                        "Build ATS backend",
                        "Java and Spring Boot",
                        null,
                        "Ho Chi Minh City",
                        LocalDate.of(2026, 9, 30));

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));

        ForbiddenActionException exception =
                assertThrows(
                        ForbiddenActionException.class,
                        () -> jobService.createJob(candidateId, request));

        assertEquals("Only Hr user can create jobs", exception.getMessage());
        verify(jobRepository, never()).save(any(Job.class));
    }
}
